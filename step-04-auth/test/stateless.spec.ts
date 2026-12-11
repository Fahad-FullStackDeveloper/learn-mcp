import { env } from "cloudflare:workers";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { beforeEach, describe, expect, it } from "vitest";
import { mcpHandler } from "../src/mcp";

// These tests call the MCP handler directly with a fabricated, already
// verified token, because token verification itself is Better Auth's job and
// is covered by the auth server. The router (src/index.ts) is what turns a
// real token into this AuthInfo and re-checks the live role in D1.

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

function identity(userId: string, orgId: string, role: string): AuthInfo {
  return {
    token: `test-token-${userId}`,
    clientId: "test-client",
    scopes: ["notes"],
    resource: new URL("http://example.com/mcp"),
    extra: { sub: userId, org_id: orgId, role },
  };
}

function mcpCall(
  authInfo: AuthInfo,
  id: number,
  method: string,
  params?: Record<string, unknown>,
) {
  return new IncomingRequest("http://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authInfo.token}`,
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
}

async function callTool(
  authInfo: AuthInfo,
  tool: string,
  args: Record<string, unknown>,
  id = 1,
): Promise<string> {
  const response = await mcpHandler.fetch(
    mcpCall(authInfo, id, "tools/call", { name: tool, arguments: args }),
    { authInfo },
  );
  expect(response.status).toBe(200);
  return response.text();
}

function toolPayload(sse: string): {
  result: { content: Array<{ text: string }>; structuredContent?: unknown; isError?: boolean };
} {
  const dataLine = sse.split("\n").find((line) => line.startsWith("data: "));
  return JSON.parse(dataLine!.slice("data: ".length));
}

function toolMessage(sse: string): string {
  return toolPayload(sse).result.content[0].text;
}

const alice = identity("user_alice", "org_acme", "admin");
const bob = identity("user_bob", "org_acme", "member");

describe("step 04 — notes behind auth, per user and per company", () => {
  it("keeps 20 concurrent create_note calls apart", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        callTool(alice, "create_note", { title: `Caller ${i}`, body: `Body for caller ${i}` }, i + 1),
      ),
    );

    results.forEach((text, i) => {
      const message = toolMessage(text);
      expect(message).toContain(`— "Caller ${i}" (other).`);
      expect(message).not.toContain(`Caller ${(i + 1) % 20}`);
    });
  });

  it("stores notes in KV: a fresh call reads back what an earlier call wrote", async () => {
    const created = await callTool(alice, "create_note", {
      title: "Karachi Foods",
      body: "Called Ali, wants a price list on Friday",
      category: "call",
    });
    const id = created.match(/note_[0-9a-z]+_[0-9a-f]{8}/)?.[0];
    expect(id).toBeTruthy();

    const fetched = await callTool(alice, "get_note", { id });
    expect(fetched).toContain("Called Ali, wants a price list on Friday");
    expect(fetched).toContain("Karachi Foods");
    // The key is built from the token identity, not just the note ID.
    expect(await env.NOTES.get(`org:org_acme:user:user_alice:note:${id}`)).toBeTruthy();
  });

  it("does not let one user read another user's note", async () => {
    const created = await callTool(alice, "create_note", {
      title: "Alice private",
      body: "Only Alice should see this",
    });
    const id = created.match(/note_[0-9a-z]+_[0-9a-f]{8}/)?.[0];
    expect(id).toBeTruthy();

    const leaked = await callTool(bob, "get_note", { id });
    expect(leaked).toContain("isError");
    expect(leaked).not.toContain("Only Alice should see this");
  });

  it("does not let another company read the note either", async () => {
    const created = await callTool(alice, "create_note", { title: "Acme secret", body: "Acme only" });
    const id = created.match(/note_[0-9a-z]+_[0-9a-f]{8}/)?.[0];

    const outsider = identity("user_eve", "org_other", "admin");
    const leaked = await callTool(outsider, "get_note", { id });
    expect(leaked).toContain("isError");
    expect(leaked).not.toContain("Acme only");
  });

  it("lists notes as short summaries, not full text", async () => {
    const longBody = `Short list check. ${"Padding words to make this body much longer than the eighty-character excerpt limit. ".repeat(4)}`;
    const created = await callTool(alice, "create_note", { title: "Long note", body: longBody });
    const id = created.match(/note_[0-9a-z]+_[0-9a-f]{8}/)?.[0];

    const listed = await callTool(alice, "list_notes", {});
    expect(listed).toContain("note(s)");
    expect(listed).not.toContain("eighty-character excerpt limit. Padding");
    expect(await callTool(alice, "get_note", { id })).toContain(longBody.slice(-40));
  });

  it("returns a recoverable error for an unknown note ID", async () => {
    const missing = await callTool(alice, "get_note", { id: "note_zzzz0000_deadbeef" });
    expect(missing).toContain("isError");
    expect(missing).toContain("list_notes");
  });

  it("returns structuredContent alongside the text summary", async () => {
    const created = await callTool(alice, "create_note", {
      title: "Structured check",
      body: "Body text",
      category: "meeting",
    });
    expect(toolPayload(created).result.structuredContent).toMatchObject({
      title: "Structured check",
      category: "meeting",
    });
    expect(toolMessage(created)).toContain("Saved note");
  });

  it("refuses list_company_members to a member, even when called directly", async () => {
    const denied = await callTool(bob, "list_company_members", {});
    expect(toolPayload(denied).result.isError).toBe(true);
    expect(toolMessage(denied)).toContain("Only an admin");
  });

  it("marks delete_note destructive and the read tools read-only", async () => {
    const response = await mcpHandler.fetch(mcpCall(alice, 1, "tools/list"), { authInfo: alice });
    const payload = JSON.parse(
      (await response.text()).split("\n").find((line) => line.startsWith("data: "))!.slice(6),
    ) as { result: { tools: Array<{ name: string; annotations?: Record<string, unknown>; outputSchema?: unknown }> } };
    const byName = new Map(payload.result.tools.map((tool) => [tool.name, tool]));
    const tool = (name: string) => {
      const found = byName.get(name);
      if (!found) throw new Error(`tools/list did not include ${name}`);
      return found;
    };
    expect(tool("list_notes").annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
    expect(tool("get_note").annotations).toMatchObject({ readOnlyHint: true });
    expect(tool("delete_note").annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true });
    expect(tool("list_company_members").annotations).toMatchObject({ readOnlyHint: true });
    for (const name of ["list_notes", "get_note", "create_note", "delete_note", "list_company_members"]) {
      expect(tool(name).outputSchema).toBeTruthy();
    }
  });
});

// The router re-reads the role from D1 on every request. These tests exercise
// that lookup directly against a small local copy of the membership table.
describe("step 04 — live membership lookup", () => {
  beforeEach(async () => {
    await env.AUTH_DB.batch([
      env.AUTH_DB.prepare(
        'CREATE TABLE IF NOT EXISTS "user" (id TEXT PRIMARY KEY, name TEXT, email TEXT, "emailVerified" INTEGER, image TEXT, "createdAt" TEXT, "updatedAt" TEXT)',
      ),
      env.AUTH_DB.prepare(
        'CREATE TABLE IF NOT EXISTS "member" (id TEXT PRIMARY KEY, "organizationId" TEXT, "userId" TEXT, role TEXT, "createdAt" TEXT)',
      ),
      env.AUTH_DB.prepare('DELETE FROM "member"'),
      env.AUTH_DB.prepare('DELETE FROM "user"'),
    ]);
  });

  it("reads the role fresh from the membership table, and stops when the row is gone", async () => {
    const { currentRole } = await import("../src/auth");
    await env.AUTH_DB.batch([
      env.AUTH_DB.prepare(
        'INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") VALUES (?, ?, ?, 0, ?, ?)',
      ).bind("user_live", "Live User", "live@example.com", new Date().toISOString(), new Date().toISOString()),
      env.AUTH_DB.prepare(
        'INSERT INTO "member" (id, "organizationId", "userId", role, "createdAt") VALUES (?, ?, ?, ?, ?)',
      ).bind("member_live", "org_live", "user_live", "admin", new Date().toISOString()),
    ]);

    expect(await currentRole("user_live", "org_live")).toBe("admin");

    // Demote: the next call must see the new role, not the old one.
    await env.AUTH_DB.prepare('UPDATE "member" SET role = ? WHERE "userId" = ?').bind("member", "user_live").run();
    expect(await currentRole("user_live", "org_live")).toBe("member");

    // Remove: the next call must find no membership at all.
    await env.AUTH_DB.prepare('DELETE FROM "member" WHERE "userId" = ?').bind("user_live").run();
    expect(await currentRole("user_live", "org_live")).toBeNull();
  });
});
