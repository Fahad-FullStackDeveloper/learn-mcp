# Step 03 — Resources and Prompts (notes)

Live MCP URL: https://learn-mcp-step-03.fahadyousufkhakwani.workers.dev/mcp

## Three MCP primitives and who controls each

| Primitive | Who controls it | How it is used |
|-----------|-----------------|----------------|
| **Tool** | The **model** (AI) | The model decides which tool to call and when. The user does not pick tools directly. |
| **Resource** | The **app or user** | The user or host app decides which resource to attach to the conversation. The model does not read resources on its own unless attached. |
| **Prompt** | The **user** | The user picks a prompt from a menu (slash command) and supplies its arguments. |

## Plan: how this notes server exposes resources and offers a prompt

- Each note is published as a resource at `note://{id}` with the note's full text as its content.
- `resources/list` lists all note URIs so clients can see what is available.
- `resources/read` returns the full text of one note when given its URI.
- A **list-changed notification** is sent whenever a note is created or deleted, so clients with an open `subscriptions/listen` stream see the updated list.
- One prompt, `summarize_notes`, is offered with an optional `tag` argument. Its messages tell the model to use the notes tools and resources to build the summary.

## Feature classification: tool, resource, or prompt?

| Feature | Primitive | Why |
|---------|-----------|-----|
| `list_notes` | Tool | Model decides when to list notes; returns structured summaries the model reads. |
| `get_note` | Tool | Model fetches one note's full text by ID on demand. |
| `create_note` | Tool | Model writes a new note — side effect, model-controlled. |
| `delete_note` | Tool | Model deletes a note — destructive, model-controlled, `destructiveHint: true`. |
| `note://{id}` | Resource | Fixed URI (`note://{id}`) that the user/app attaches to conversation; read-only data. |
| `summarize_notes` | Prompt | User picks it from a slash menu, supplies optional `tag` argument. |

## Practice answers

*(To be filled by the learner before opening the README answers.)*

Practice: 1 D, 2 A, 3 B, 4 C, 5 D, 6 A, 7 B, 8 C, 9 D, 10 B

## Reflection

1. What I learned: Resources and prompts are two of the three MCP primitives. Resources are fixed data at a URI that the user or host app attaches to the conversation — the model does not read them on its own. Prompts are named message templates that the user picks from a menu. Tools are different: the model decides which tool to call.

2. What was hard and how I got past it: It was confusing at first to decide whether something should be a tool, resource, or prompt. I got past it by remembering: if the model needs to act on its own, use a tool; if the user wants to attach fixed data to a chat, use a resource; if the user wants to start a task from a menu, use a prompt.

3. What I will learn next on my own: Step 04 (auth with Better Auth and D1), and how skills over MCP (step 10) are now the better way to ship reusable procedures instead of prompts.
