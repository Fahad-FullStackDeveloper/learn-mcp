import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
// Tools read their bindings (here the NOTES KV namespace) from this import,
// not from a value kept in memory between requests.
import { env } from "cloudflare:workers";
import { z } from "zod";
import { listCompanyMembers } from "./auth";

// A fresh server is built for EVERY request (2026-07-28 spec: no sessions).
// Notes are NOT held here: Cloudflare runs many copies of this Worker and
// any copy may answer the next call (book lesson 17.4). A note saved in one
// copy's memory would be missing from the next, so every note lives in
// Workers KV, which every copy can read. KV is eventually consistent (a
// write can take up to a minute to reach other regions) — fine for notes.
//
// Every request arrives with a verified token. The user, company and role are
// read from it (role re-checked in D1 by the router on every call), and the
// KV prefix is built from them. A tool argument can never choose a company or
// user, so one user cannot reach another user's notes by guessing an ID.

// The caller's identity, taken only from the verified token plus the live
// membership lookup done in src/index.ts.
type Identity = {
  userId: string;
  orgId: string;
  role: string;
};

function notePrefix(identity: Identity): string {
  return `org:${identity.orgId}:user:${identity.userId}:note:`;
}

// The category enum keeps bad values out early instead of storing it later.
// The custom message lists the allowed values so the model can correct itself.
const categorySchema = z.enum(["call", "meeting", "follow_up", "other"], {
  error: "category must be one of: call, meeting, follow_up, other.",
});

// Tight ID format: an invalid ID fails validation with a message that says
// how to get a real one, instead of reaching KV and missing.
const noteIdSchema = z
  .string()
  .min(1, "A note ID is required.")
  .max(128, "That is too long to be a note ID.")
  .regex(
    /^note_[0-9a-z]+_[0-9a-f]{8}$/,
    "That is not a note ID (they look like note_m1abc23_x7f3k9q2). Use list_notes to see your note IDs.",
  )
  .describe("The note's ID, as returned by list_notes or create_note");

type Note = {
  id: string;
  title: string;
  body: string;
  category: z.infer<typeof categorySchema>;
  createdAt: string;
  updatedAt: string;
};

// Output schemas: every tool returns structuredContent matching these, plus
// a short text summary for hosts that only read text.
const listOutputSchema = z.object({
  notes: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      category: categorySchema,
      updatedAt: z.string(),
      excerpt: z.string().describe("First 80 characters of the note's text"),
    }),
  ),
  nextCursor: z
    .string()
    .nullable()
    .describe("Pass as `cursor` for the next page, or null if there is none"),
});

const getOutputSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  category: categorySchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

const createOutputSchema = z.object({
  id: z.string().describe("The new note's ID, needed for get_note/delete_note"),
  title: z.string(),
  category: categorySchema,
  createdAt: z.string(),
});

const deleteOutputSchema = z.object({
  id: z.string(),
  title: z.string().describe("Title of the note that was deleted"),
  deleted: z.literal(true),
});

const membersOutputSchema = z.object({
  members: z.array(
    z.object({
      userId: z.string(),
      name: z.string(),
      email: z.string(),
      role: z.string(),
    }),
  ),
});

function newNoteId(): string {
  const time = Date.now().toString(36);
  const random = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  return `note_${time}_${random}`;
}

// Read one note from KV. A value that is not valid JSON would otherwise
// throw a parse error at the model; report it as `corrupt` so the caller
// can answer with a recoverable message instead of blaming the caller's ID.
type ReadOutcome =
  | { status: "ok"; note: Note }
  | { status: "missing" }
  | { status: "corrupt" };

async function readNote(key: string): Promise<ReadOutcome> {
  const raw = await env.NOTES.get(key);
  if (!raw) return { status: "missing" };
  try {
    return { status: "ok", note: JSON.parse(raw) as Note };
  } catch {
    return { status: "corrupt" };
  }
}

// First 80 characters of the body, flattened — shared by the text summary
// and the structured excerpt so both always agree.
function excerptOf(note: Note): string {
  const flat = note.body.replace(/\s+/g, " ").trim();
  return flat.length > 80 ? `${flat.slice(0, 80)}…` : flat;
}

// One line per note for list results: short summaries keep the model's
// context small (full text belongs to get_note).
function summarize(note: Note): string {
  return `- ${note.id} | ${note.title} | ${note.category} | updated ${note.updatedAt} | "${excerptOf(note)}"`;
}

type McpContext = { era: "legacy" | "modern"; authInfo?: AuthInfo };

function identityFrom(ctx: McpContext): Identity {
  const extra = ctx.authInfo?.extra as
    | { sub?: string; org_id?: string; role?: string }
    | undefined;
  if (!ctx.authInfo || !extra?.sub || !extra.org_id || !extra.role) {
    // The router only calls the handler after verifying a token and the
    // user's current membership, so reaching this means a wiring bug.
    throw new Error("MCP handler called without a verified identity.");
  }
  return { userId: extra.sub, orgId: extra.org_id, role: extra.role };
}

function createServer(ctx: McpContext) {
  const identity = identityFrom(ctx);
  const prefix = notePrefix(identity);

  const server = new McpServer(
    { name: "learn-mcp-step-04", version: "0.1.0" },
    {
      instructions:
        "Account notes for sales reps. Notes are private to the signed-in user. Use list_notes to find a note's ID, get_note for one note's full text, create_note to save a new note, and delete_note to remove one. Admins can use list_company_members to see their company's people.",
    },
  );

  server.registerTool(
    "list_notes",
    {
      title: "List notes",
      description:
        "List the caller's own notes as one short summary per note (ID, title, category, dates, first 80 characters of the text), oldest first, up to `limit` per call. Use this to see which notes exist or to find an ID for get_note/delete_note. For one note's full text, use get_note instead.",
      inputSchema: z.object({
        limit: z
          .number({ error: "limit must be a number, e.g. 20." })
          .int("limit must be a whole number.")
          .min(1, "limit must be at least 1.")
          .max(50, "limit cannot be more than 50 — ask for the next page with cursor instead.")
          .default(20)
          .describe("How many notes to return, 1 to 50. Defaults to 20."),
        cursor: z
          .string({ error: "cursor must be the string from the previous list_notes result." })
          .min(1, "cursor must not be empty — copy it from the previous list_notes result.")
          .max(256, "That cursor is not from this server.")
          .optional()
          .describe("The cursor from a previous list_notes result; returns the next page."),
      }),
      outputSchema: listOutputSchema,
      // Reads only, never writes: hosts may auto-approve it.
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ limit, cursor }) => {
      // The prefix is this user's slice of the namespace, so listing never
      // sees another user's (or another company's) notes.
      const page = await env.NOTES.list({ prefix, limit, cursor });

      // A key listed and then read can vanish between the two calls (KV is
      // eventually consistent), so drop anything unreadable.
      const notes = (
        await Promise.all(
          page.keys.map(async (key) => {
            const outcome = await readNote(key.name);
            return outcome.status === "ok" ? outcome.note : null;
          }),
        )
      ).filter((note): note is Note => note !== null);

      const nextCursor = page.list_complete ? null : (page.cursor ?? null);
      const structured = {
        notes: notes.map((note) => ({
          id: note.id,
          title: note.title,
          category: note.category,
          updatedAt: note.updatedAt,
          excerpt: excerptOf(note),
        })),
        nextCursor,
      };

      const text =
        notes.length === 0
          ? "No notes yet. Use create_note to save the first one."
          : `${notes.length} note(s):\n${notes
              .map(summarize)
              .join("\n")}${
              nextCursor
                ? `\nNext page: call list_notes again with cursor "${nextCursor}".`
                : ""
            }`;

      return {
        content: [{ type: "text", text }],
        structuredContent: structured,
      };
    },
  );

  server.registerTool(
    "get_note",
    {
      title: "Get note",
      description:
        "Fetch one of the caller's own notes, in full, by its ID. Use list_notes first when you do not know the ID.",
      inputSchema: z.object({
        id: noteIdSchema,
      }),
      outputSchema: getOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ id }) => {
      // Build the key from the caller's identity: another user's note ID
      // simply does not exist under this prefix.
      const outcome = await readNote(`${prefix}${id}`);
      if (outcome.status !== "ok") {
        // Recoverable: says what happened and what to do next. Error results
        // carry no structuredContent — the output schema describes success.
        const message =
          outcome.status === "corrupt"
            ? `The note "${id}" exists but could not be read. Ask the user to recreate it with create_note.`
            : `No note has the ID "${id}". Call list_notes to see your notes and their IDs.`;
        return {
          content: [{ type: "text", text: message }],
          isError: true,
        };
      }
      const note = outcome.note;
      return {
        content: [
          {
            type: "text",
            text: `Title: ${note.title}\nCategory: ${note.category}\nCreated: ${note.createdAt}\nUpdated: ${note.updatedAt}\n\n${note.body}`,
          },
        ],
        structuredContent: note,
      };
    },
  );

  server.registerTool(
    "create_note",
    {
      title: "Create note",
      description:
        "Save a new account note (for example: called Ali at Karachi Foods, wants a price list on Friday). Returns the new note's ID, which get_note and delete_note need.",
      inputSchema: z.object({
        title: z
          .string({ error: "title is required — a short heading for the note." })
          .min(1, "title must not be empty.")
          .max(120, "title must be 120 characters or fewer.")
          .describe("Short heading for the note, 1 to 120 characters."),
        body: z
          .string({
            error:
              "body is required — the note's text, 1 to 5000 characters.",
          })
          .min(1, "body must not be empty.")
          .max(5000, "body must be 5000 characters or fewer — split very long notes into two.")
          .describe("The note's text, 1 to 5000 characters."),
        category: categorySchema
          .default("other")
          .describe("What kind of note this is. Defaults to 'other'."),
      }),
      outputSchema: createOutputSchema,
      // Writes a new note but destroys nothing: not read-only, not destructive.
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ title, body, category }) => {
      const now = new Date().toISOString();
      const note: Note = {
        id: newNoteId(),
        title,
        body,
        category,
        createdAt: now,
        updatedAt: now,
      };
      await env.NOTES.put(`${prefix}${note.id}`, JSON.stringify(note));
      notify.resourcesChanged();
      return {
        content: [
          {
            type: "text",
            text: `Saved note ${note.id} — "${note.title}" (${note.category}).`,
          },
        ],
        structuredContent: {
          id: note.id,
          title: note.title,
          category: note.category,
          createdAt: note.createdAt,
        },
      };
    },
  );

  server.registerTool(
    "delete_note",
    {
      title: "Delete note",
      description:
        "Permanently delete one of the caller's own notes by its ID. This cannot be undone; call get_note first to check the note if you are not sure which one to delete.",
      inputSchema: z.object({
        id: noteIdSchema,
      }),
      outputSchema: deleteOutputSchema,
      // Permanently removes data — the host uses this to ask first.
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ id }) => {
      const key = `${prefix}${id}`;
      const outcome = await readNote(key);
      if (outcome.status !== "ok") {
        // Never delete a value we could not read: the caller may have the
        // wrong ID, and a blind delete would hide a real bug.
        const message =
          outcome.status === "corrupt"
            ? `The note "${id}" exists but could not be read, so it was NOT deleted. Ask the user to confirm before retrying.`
            : `No note has the ID "${id}", so nothing was deleted. Call list_notes to see your notes and their IDs.`;
        return {
          content: [{ type: "text", text: message }],
          isError: true,
        };
      }
      await env.NOTES.delete(key);
      notify.resourcesChanged();
      const note = outcome.note;
      return {
        content: [
          { type: "text", text: `Deleted note ${note.id} — "${note.title}".` },
        ],
        structuredContent: {
          id: note.id,
          title: note.title,
          deleted: true as const,
        },
      };
    },
  );

  // Admin-only: a member who calls it by name (not just from the tool list)
  // still gets a clear refusal, because the check runs in the handler.
  server.registerTool(
    "list_company_members",
    {
      title: "List company members (admins only)",
      description:
        "List the people in the caller's company and their roles. Admins only; members get an error. Use this to see who is in the company before inviting or acting on their behalf.",
      inputSchema: z.object({}),
      outputSchema: membersOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async () => {
      if (identity.role !== "admin") {
        return {
          content: [
            {
              type: "text",
              text: "Only an admin can list company members. Ask an admin in your company if you need this.",
            },
          ],
          isError: true,
        };
      }
      const members = await listCompanyMembers(identity.orgId);
      const text =
        members.length === 0
          ? "No members found for your company."
          : members
              .map((m) => `- ${m.name || m.email} <${m.email}> | ${m.role}`)
              .join("\n");
      return {
        content: [{ type: "text", text: `Company members:\n${text}` }],
        structuredContent: { members },
      };
    },
  );

  // Resource: each of the caller's notes as a note://{id} URI with its full
  // text as content.
  server.registerResource(
    "note",
    new ResourceTemplate("note://{id}", {
      list: async () => {
        const page = await env.NOTES.list({ prefix });
        const notes = await Promise.all(
          page.keys.map(async (key) => {
            const outcome = await readNote(key.name);
            return outcome.status === "ok" ? outcome.note : null;
          }),
        );
        return {
          resources: notes
            .filter((note): note is Note => note !== null)
            .map((note) => ({
              uri: `note://${note.id}`,
              name: note.title,
              description: `${note.category} note, updated ${note.updatedAt}`,
              mimeType: "text/plain",
            })),
        };
      },
      complete: {
        id: async (value) => {
          const page = await env.NOTES.list({ prefix });
          const ids = page.keys.map((key) => key.name.slice(prefix.length));
          return ids.filter((id) => id.startsWith(value));
        },
      },
    }),
    {
      description: "A single note's full text, by its ID.",
      mimeType: "text/plain",
    },
    async (uri: URL, variables) => {
      // For note://{id}, the note ID is the URI host (for example,
      // note://note_m1abc23_deadbeef), not its path. Accept a path form too
      // so the handler stays robust if a client normalizes the URI differently.
      const templateId = variables.id;
      const id =
        (Array.isArray(templateId) ? templateId[0] : templateId) ||
        uri.hostname ||
        uri.pathname.replace(/^\//, "");
      // Some MCP clients keep reopening the resource with an empty URI after
      // its note has been deleted. Return the current note index in that case
      // so the learner can choose a fresh ID instead of seeing a dead link.
      if (!id) {
        const page = await env.NOTES.list({ prefix });
        const notes = await Promise.all(
          page.keys.map(async (key) => {
            const outcome = await readNote(key.name);
            return outcome.status === "ok" ? outcome.note : null;
          }),
        );
        const available = notes.filter((note): note is Note => note !== null);
        const text = available.length
          ? `Choose a note ID from the current notes:\n${available.map(summarize).join("\n")}`
          : "No notes yet. Call create_note to save the first one, then refresh this resource.";
        return {
          contents: [{ uri: uri.toString(), text, mimeType: "text/plain" }],
        };
      }
      const parsedId = noteIdSchema.safeParse(id);
      if (!parsedId.success) {
        throw new Error("That is not a note URI. Use list_notes to find a note.");
      }
      const outcome = await readNote(`${prefix}${id}`);
      if (outcome.status !== "ok") {
        throw new Error(
          outcome.status === "corrupt"
            ? `Cannot read note "${id}" — the stored data is corrupt.`
            : `No note with ID "${id}" — use list_notes to see your note IDs.`,
        );
      }
      return {
        contents: [{ uri: `note://${id}`, text: outcome.note.body, mimeType: "text/plain" }],
      };
    },
  );

  // Prompt: summarize_notes with an optional tag argument.
  server.registerPrompt(
    "summarize_notes",
    {
      description:
        "Summarize notes, optionally filtered by a category tag. Use list_notes or get_note for the raw data.",
      argsSchema: z.object({
        tag: categorySchema.optional().describe("Only summarize notes with this category (call, meeting, follow_up, other)."),
      }),
    },
    async ({ tag }) => {
      const page = await env.NOTES.list({ prefix });
      const notes = (
        await Promise.all(
          page.keys.map(async (key) => {
            const outcome = await readNote(key.name);
            return outcome.status === "ok" ? outcome.note : null;
          }),
        )
      ).filter((note): note is Note => note !== null);

      const filtered = tag ? notes.filter((n) => n.category === tag) : notes;
      const lines = filtered.map((n) => `- ${n.title} (${n.category}): ${excerptOf(n)}`);
      const text = lines.length ? lines.join("\n") : "No notes.";
      const tagSuffix = tag ? ` with tag "${tag}"` : "";

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Summarize these notes${tagSuffix}:\n${text}`,
            },
          },
        ],
      };
    },
  );

  return server;
}

// The handler is created ONCE at module level. The factory inside it creates
// a new McpServer per request, so no state is shared between calls.
export const mcpHandler = createMcpHandler(createServer);
export const notify = mcpHandler.notify;
