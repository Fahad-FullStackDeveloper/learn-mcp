# Step 02 — Tool Design (notes)

Live MCP URL: https://learn-mcp-step-02.fahadyousufkhakwani.workers.dev/mcp

## Bad vs good: `handle_notes` vs `get_note`

Both files are in this step: the bad one is `src/bad-tool.ts` (never imported,
so it is not deployed), the good one is `get_note` in `src/index.ts`.

| | Bad: `handle_notes` | Good: `get_note` |
| --- | --- | --- |
| Name | `handle_notes` — "handle" could mean read, write, update or delete | `get_note` — the user's own words for reading one note |
| Description | empty | says it fetches one note's **full text by ID**, and to use `list_notes` first if the ID is unknown |
| Input schema | one optional `x: z.string()` for everything | required `id`, 1–128 chars, regex-checked, with a message that points to `list_notes` |
| Output | raw JSON of the arguments | `outputSchema` (typed note) **plus** a short text summary |
| Annotations | none — the host must assume the worst case | `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true` |
| Errors | whatever `JSON.stringify` produces | `isError: true` with "No note has the ID … Call list_notes …" |
| Read/write split | mixed into one tool | reads (`list_notes`, `get_note`) and writes (`create_note`, `delete_note`) are separate tools |

**Why the good version gets called correctly more often**

1. **The model only sees names, descriptions and schemas.** It never reads
   `src/index.ts`. With an empty description and an argument called `x`, the
   model has to guess what the tool does — and a guess sometimes goes wrong.
   Book lesson 17.2: the model picks tools from their names, descriptions
   and schemas.
2. **The name is a search key.** Some clients (claude.ai among them) load a
   connector's tools on demand: they search for words from the user's
   request and show the model only the matches. "Show my notes" contains
   *notes*, which matches `list_notes`/`get_note`; nothing in the request
   matches *handle*, so `handle_notes` may never be shown at all.
3. **Tight schemas fail early and clearly.** A bad ID is rejected by the
   schema with a message that says how to get a real one, instead of
   reaching KV, missing, and coming back as a confusing empty result.
4. **Annotations let the host protect the user.** With no annotations the
   host cannot tell a lookup from a delete, so it either blocks everything
   (annoying) or confirms nothing (dangerous). `destructiveHint: true` on
   `delete_note` is what makes a host ask before the call.
5. **One action per tool.** A combined `handle_notes(action: ...)` would
   share one schema and one set of annotations between a harmless list and
   a delete, so the host could not treat them differently.

## Practice answers

Practice: 1 B, 2 A, 3 C, 4 D, 5 A, 6 B, 7 D, 8 A, 9 C, 10 D

## Reflection

- What I learned: A model chooses tools only from their names, descriptions and schemas, so tight Zod schemas, clear names (list_notes, get_note, create_note, delete_note) and annotations (readOnlyHint, destructiveHint) are what make an MCP server actually usable.

- What was hard and how I got past it: Returning recoverable errors instead of throwing — isError: true with a message that tells the model what to do next (for example, call list_notes for a bad ID) — took several tries, but it made the tools far more reliable in Claude and ChatGPT.

- What I will learn next on my own: How to add resources and prompts to an MCP server (step 03), and keep practising so I can build client-ready MCP apps for paying international clients.

