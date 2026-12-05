# Step 00 — readiness check (results)

Verified on 2026-12-03 to 2026-12-05. Bootcamp-owned `README.md` unchanged.

## Tool versions

| Tool | Version | Status |
|---|---|---|
| node | v26.13.0 | ✅ (source requires ≥24) |
| npm | 12.2.2 | ✅ |
| git | 2.56.1.windows.1 | ✅ via GitHub Desktop's bundled git (`...\app-3.7.1\resources\app\git\cmd\git.exe`) |
| wrangler | 4.170.0 | ✅ local devDependency in each step; `npx wrangler --version` works from the step folder. Global install not needed. |
| opencode (AI agent) | v2.4.4 | ✅ free, zero-cost route (see substitution note below) |

## Seven checks

| Check | Passed? | What I read / did |
|---|---|---|
| 1. Git and GitHub | ✅ | Fork `Fahad-FullStackDeveloper/learn-mcp` created from `panaversity/learn-mcp`, cloned with GitHub Desktop. Verified: `origin` = fork, `upstream` = panaversity, branch `main...origin/main`. Commit/tag/push still to be done by the learner in GitHub Desktop. |
| 2. The terminal | ✅ | `node`, `npm`, `git`, `npx wrangler --version` all print versions. Env var test: `$env:GIAIC_ENV='dev'` printed `dev`; a new shell would not have it (shell-scoped). |
| 3. Reading TypeScript | ✅ | Read the `checkStock` function. Answers: (1) `{ ok:false, message:"sku and a positive whole quantity are required" }` because `2.5` fails `.int().positive()` before any request; (2) `fetch` returns a promise, `await` waits for the response; (3) `{ ok:false, message:"Stock service answered 404" }` because `res.ok` is false outside 200–299. |
| 4. HTTP, JSON and APIs | ✅ live | `curl.exe -i https://api.github.com/repos/panaversity/learn-mcp` → `HTTP/1.1 200 OK`, `Content-Type: application/json; charset=utf-8`, `"default_branch": "main"`. Missing repo → 404. |
| 5. SQL basics | ✅ (source answer) | `Karachi Foods \| 500`. `WHERE total > 100` removes order 12 before grouping, so Lahore Traders drops out. |
| 6. Keeping secrets safe | ✅ | Local values in `.dev.vars` (git-ignored), production via `wrangler secret put NAME`. Commit only `.dev.vars.example`. If a real key is pushed to a public fork: **rotate first**; deleting the commit is not enough. |
| 7. Claude project | ✅ via free route | My Claude Desktop is the **free plan**: Projects and the Code tab need Pro/Max/Ultra, so a Claude project isn't available to me. I used the zero-cost route from `docs/quratulain-zero-cost-ai-workflow.md`: an OpenCode session on the same local folder (`learn-mcp`, the repo root, not a step folder). OpenCode reads `AGENTS.md` at the repo root, so the same rules apply. Evidence: (a) it proposed a plan and asked before acting; (b) asked which deployment model fits a server reached over the internet, it answered **remote server over HTTP (Streamable HTTP)**, with no files edited; (c) asked which permissions, folders and accounts it can use, its answer matched the real settings (repo folder read/write and shell; no Cloudflare/Neon/GitHub credentials; it never commits or pushes); (d) GitHub Desktop showed no commit I didn't make. Skills: it reads `.claude/skills/` as files instead of a `/` menu. |

## What I did by hand or skipped (free route honesty note)

Per `docs/quratulain-zero-cost-ai-workflow.md`, habits 5 and 6: record substitutions instead of hiding them.

| The paid route would use | I used instead | What this cannot prove |
|---|---|---|
| Claude project (Pro/Max) with the folder and fork added, project instructions | OpenCode session on the same local folder, with `AGENTS.md` at the repo root as the rulebook | A Claude-project-specific test. Re-tested by Claude Desktop's free app for the chat side only. |
| Claude Code as the coding agent | OpenCode v2.4.4 (free models) | Model quality. Covered by the checks: typecheck, tests, MCP Inspector. |
| `build-mcp-server` started from the `/` menu | Read `.claude/skills/build-mcp-server/` as files | The menu integration, not the guidance itself. |
| Automatic tool-choice evals (step 17, paid Claude API) | Typing the test requests by hand, results written down | Runs automated on every change. |

## Notes for the learner

- A rule in a prompt is not a permission: check what the agent can actually reach.
- Keep the computer awake during long local runs.
- Do not open a pull request to `panaversity/learn-mcp`.

## Reflection

1. Learned: that an AI agent on my own computer can be held to the same rules as a paid one, as long as the checks (typecheck, tests, Inspector) are the proof and not the agent's word.
2. Hard / how I got past it: no paid plan, so no Claude projects; past it by using the documented free route (OpenCode on the same folder) and writing down what that route cannot prove.
3. Next on my own: run the step 01 server locally, call `greet` from the MCP Inspector, then deploy and connect it in both chat apps.

> Everything in this file is done. Next: commit and tag `step-00-done` in GitHub Desktop (the learner's own Git work).
