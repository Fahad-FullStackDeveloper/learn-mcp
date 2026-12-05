# Step 00 — Readiness check (my results)

I verified these on 2026-12-03 to 2026-12-05. I did not change the bootcamp-owned `README.md`.

## Tool versions

| Tool | Version | Status |
|---|---|---|
| node | v26.13.0 | ✅ (the bootcamp needs 24 or later) |
| npm | 12.2.2 | ✅ |
| git | 2.56.1.windows.1 | ✅ through GitHub Desktop's bundled git (`...\app-3.7.1\resources\app\git\cmd\git.exe`) |
| wrangler | 4.170.0 | ✅ local devDependency in each step; `npx wrangler --version` works from the step folder. I did not install it globally. |
| opencode (coding tool) | v2.4.4 | ✅ free, zero-cost route (see the substitution note below) |

## Seven checks

| Check | Passed? | What I read / did |
|---|---|---|
| 1. Git and GitHub | ✅ | I forked `panaversity/learn-mcp` to `Fahad-FullStackDeveloper/learn-mcp` and cloned it with GitHub Desktop. `origin` = my fork, `upstream` = panaversity, branch `main...origin/main`. I committed `107aa33`, tagged `step-00-done` and pushed it to my fork. |
| 2. The terminal | ✅ | `node`, `npm`, `git` and `npx wrangler --version` all print versions. I set `$env:GIAIC_ENV='dev'` and it printed `dev`; a new shell does not have it, because it is shell-scoped. |
| 3. Reading TypeScript | ✅ | I read the `checkStock` function. My answers: (1) `{ ok:false, message:"sku and a positive whole quantity are required" }` because `2.5` fails `.int().positive()` before any request; (2) `fetch` returns a promise, and `await` waits for the response; (3) `{ ok:false, message:"Stock service answered 404" }` because `res.ok` is false outside 200–299. |
| 4. HTTP, JSON and APIs | ✅ live | I ran `curl.exe -i https://api.github.com/repos/panaversity/learn-mcp` and got `HTTP/1.1 200 OK`, `Content-Type: application/json; charset=utf-8`, `"default_branch": "main"`. A missing repo returns 404. |
| 5. SQL basics | ✅ (source answer) | `Karachi Foods \| 500`. `WHERE total > 100` removes order 12 before grouping, so Lahore Traders drops out. |
| 6. Keeping secrets safe | ✅ | I keep local values in `.dev.vars` (git-ignored) and production values through `wrangler secret put NAME`. I commit only `.dev.vars.example`. If a real key reaches a public fork, I rotate it first; deleting the commit is not enough. |
| 7. Claude project | ✅ via free route | My Claude Desktop is the **free plan**, and Projects and the Code tab need Pro/Max/Ultra, so I could not create a Claude project. I used the zero-cost route from `docs/quratulain-zero-cost-ai-workflow.md`: I ran OpenCode on the same local clone (`learn-mcp`, the repo root, not a step folder). It read `AGENTS.md` at the repo root, so the same rules applied. What I checked: (a) I asked for a plan first, and it gave one before changing any files; (b) I asked which deployment model fits a server that Claude and ChatGPT reach over the internet, and it answered **remote server over HTTP (Streamable HTTP)** without editing files; (c) I asked which permissions, folders and accounts it could use, and the answer matched my real settings (repo folder read/write and shell; no Cloudflare/Neon/GitHub credentials; it does not commit or push); (d) GitHub Desktop showed no commit I did not make. For skills, I read `.claude/skills/` as files instead of using a `/` menu. |

## What I did by hand or skipped (free-route honesty note)

Following `docs/quratulain-zero-cost-ai-workflow.md` (habits 5 and 6), I recorded the substitutions instead of hiding them.

| The paid route would use | What I did instead | What this cannot prove |
|---|---|---|
| Claude project (Pro/Max) with the folder and fork added, plus project instructions | I used OpenCode on the same local folder, with `AGENTS.md` at the repo root as the rulebook | A Claude-project-specific test. I re-tested the chat side in Claude Desktop's free app. |
| Claude Code as the coding tool | OpenCode v2.4.4 with free models | Model quality. I covered it with typecheck, tests and the MCP Inspector. |
| `build-mcp-server` started from the `/` menu | I read `.claude/skills/build-mcp-server/` as files | The menu integration, not the guidance itself. |
| Automatic tool-choice evals (step 17, paid Claude API) | I typed the test requests by hand and wrote down the results | Runs automated on every change. |

## Notes to myself

- A rule in a prompt is not a permission: I check what the tool can actually reach.
- Keep the computer awake during long local runs.
- Never open a pull request to `panaversity/learn-mcp`.

## Reflection

1. Learned: I can use a free AI tool on my own computer and still follow the same rules as a paid setup, as long as the proof is typecheck, tests and the MCP Inspector, not the tool's word.
2. Hard / how I got past it: I have the free Claude plan, so Projects and the Code tab were not available. I got past it with the documented zero-cost route (OpenCode on the same folder) and I wrote down what that route cannot prove.
3. Next on my own: I will run the Step 01 server locally, call `greet` from the MCP Inspector, then deploy it and connect it in Claude and ChatGPT.

> Step 00 is complete: first commit `107aa33` (tag `step-00-done`), and this final notes revision is tagged `step-00-done-v2`. Both are pushed to my fork.
