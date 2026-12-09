import { env } from "cloudflare:workers";
import {
  createExecutionContext,
  waitOnExecutionContext,
} from "cloudflare:test";
import { describe, expect, it } from "vitest";
import worker from "../src";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

function mcpCall(id: number, tool: string, args: Record<string, unknown>) {
  return new IncomingRequest("http://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // Streamable HTTP requires the client to accept both response shapes.
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: tool, arguments: args },
    }),
  });
}

async function callTool(
  tool: string,
  args: Record<string, unknown>,
  id = 1,
): Promise<string> {
  const ctx = createExecutionContext();
  const response = await worker.fetch(mcpCall(id, tool, args), env, ctx);
  await waitOnExecutionContext(ctx);
  expect(response.status).toBe(200);
  return response.text();
}

// Pull the tool's own message out of the SSE (or plain JSON) response, so
// assertions read the text the model would see instead of escaped JSON.
function toolMessage(sse: string): string {
  const dataLine = sse
    .split("\n")
    .find((line) => line.startsWith("data: "));
  const payload = JSON.parse(dataLine!.slice("data: ".length));
  return payload.result.content[0].text as string;
}

describe("step 03 — notes toolset", () => {
  it("keeps 20 concurrent create_note calls apart", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        callTool(
          "create_note",
          { title: `Caller ${i}`, body: `Body for caller ${i}` },
          i + 1,
        ),
      ),
    );

    results.forEach((text, i) => {
      // Each response names exactly the caller that made it — if the server
      // had shared state, titles would leak between concurrent calls.
      const message = toolMessage(text);
      expect(message).toContain(`— "Caller ${i}" (other).`);
      const other = `Caller ${(i + 1) % 20}`;
      expect(message).not.toContain(other);
    });
  });

  it("stores notes in KV: a fresh call reads back what an earlier call wrote", async () => {
    // Two separate requests are two separate McpServer instances. The only
    // place both can see the note is KV — module memory would not survive.
    const created = await callTool("create_note", {
      title: "Karachi Foods",
      body: "Called Ali, wants a price list on Friday",
      category: "call",
    });
    const id = created.match(/note_[0-9a-z]+_[0-9a-f]{8}/)?.[0];
    expect(id).toBeTruthy();

    const fetched = await callTool("get_note", { id });
    expect(fetched).toContain("Called Ali, wants a price list on Friday");
    expect(fetched).toContain("Karachi Foods");
  });

  it("lists notes as short summaries, not full text", async () => {
    const longBody = `Short list check. ${"Padding words to make this body much longer than the eighty-character excerpt limit. ".repeat(4)}`;
    const created = await callTool("create_note", {
      title: "Long note",
      body: longBody,
    });
    const id = created.match(/note_[0-9a-z]+_[0-9a-f]{8}/)?.[0];
    expect(id).toBeTruthy();

    const listed = await callTool("list_notes", {});
    expect(listed).toContain("note(s)");
    // The list shows only the first ~80 characters of the body…
    expect(listed).not.toContain("eighty-character excerpt limit. Padding");
    // …while get_note still returns the full text.
    const tail = longBody.slice(-40);
    const fetched = await callTool("get_note", { id });
    expect(fetched).toContain(tail);
  });

  it("returns a recoverable error for an unknown note ID", async () => {
    const missing = await callTool("get_note", {
      id: "note_zzzz0000_deadbeef",
    });
    expect(missing).toContain("isError");
    expect(missing).toContain("list_notes");
  });

  it("returns structuredContent alongside the text summary", async () => {
    const created = await callTool("create_note", {
      title: "Structured check",
      body: "Body text",
      category: "meeting",
    });
    const payload = JSON.parse(
      created.split("\n").find((line) => line.startsWith("data: "))!.slice(6),
    );
    // Typed fields the model and a widget can both read, not just prose.
    expect(payload.result.structuredContent).toMatchObject({
      title: "Structured check",
      category: "meeting",
    });
    // The human-readable summary is still there.
    expect(payload.result.content[0].text).toContain("Saved note");
  });

  it("marks delete_note destructive and the read tools read-only", async () => {
    const ctx = createExecutionContext();
    const request = new IncomingRequest("http://example.com/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);
    const payload = JSON.parse(
      (await response.text()).split("\n").find((line) => line.startsWith("data: "))!.slice(6),
    ) as {
      result: {
        tools: Array<{
          name: string;
          annotations?: Record<string, unknown>;
          outputSchema?: unknown;
        }>;
      };
    };
    const byName = new Map(payload.result.tools.map((tool) => [tool.name, tool]));
    const tool = (name: string) => {
      const found = byName.get(name);
      if (!found) throw new Error(`tools/list did not include ${name}`);
      return found;
    };
    expect(tool("list_notes").annotations).toMatchObject({
      readOnlyHint: true,
      destructiveHint: false,
    });
    expect(tool("get_note").annotations).toMatchObject({
      readOnlyHint: true,
    });
    expect(tool("delete_note").annotations).toMatchObject({
      readOnlyHint: false,
      destructiveHint: true,
    });
    // Every tool advertises an output schema for structured results.
    for (const name of ["list_notes", "get_note", "create_note", "delete_note"]) {
      expect(tool(name).outputSchema).toBeTruthy();
    }
  });
});
