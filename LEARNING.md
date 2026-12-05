# LEARNING.md — bootcamp learning journal

> Ye file **meri learning** ke liye hai (graded nahi). Har step ka asli graded reflection us step ke `NOTES.md` me hai.
> Yahan har step ke baad 3 sawaal ka jawab + proof + honest gaps likhe jayenge, taake baad me bina help dobara kar sakoon.

**Rule (bootcamp):** "Jo submit kar rahe ho, agar usay samjha nahi sakte to seekha nahi."
**Kaam:** `learn-mcp\` = mera fork. Commit/tag/push main khud GitHub Desktop me karta hoon; agent nahi.

---

## Handover — naya session yahan se shuru kare

**Last updated:** 5 Dec 2026

| Item | State |
|---|---|
| Step 00 | 7/7 checks ✅, `NOTES.md` + `LEARNING.md` + `MY-CHECKLIST.md` ready. **Baaki:** commit + tag `step-00-done` + push (main) |
| Step 01 | Code ready: `npm run typecheck` ✅, `npm test` ✅ (20 concurrent calls). **Baaki:** `wrangler login` → deploy → live URL → `claude.png` / `chatgpt.png` |
| Step 02+ | Not started |

**Environment:** Node v26.13.0 · npm 12.2.2 · git 2.56.1 (GitHub Desktop bundled) · Wrangler 4.170.0 (local per step) · OpenCode v2.4.4 · no Docker.

**Rules jinko har session me dohrana hai:**
1. Bootcamp-owned files edit nahi: `README.md`, `AGENTS.md`, `SUBMITTING.md`, `.claude/skills/`, step READMEs. Notes sirf `NOTES.md` me.
2. Agent commit/push nahi karta. Main GitHub Desktop me karta hoon.
3. MCP spec 2026-07-28: stateless, `createMcpHandler`, `@modelcontextprotocol/server` (v2, not v1 `sdk`), `z.object(...)` for every schema, `@cloudflare/vitest-plugin`.
4. `Accept: application/json, text/event-stream` header zaroori hai, warna 406.
5. `instructions` = `McpServer` constructor ka **doosra** argument.
6. `compatibility_date` = UTC date.
7. Free route me jo paid cheez nahi mili, wo haath se ki aur `NOTES.md` me honest gap likha.

---

## Step 00 — Readiness check

**Date:** 5 Dec 2026 · **Agent:** OpenCode v2.4.4 (free route) · **Graded file:** `step-00-readiness-check/NOTES.md`

### Maqsad (ek line)
Banane se pehle confirm karna ke paas wo 7 skills hain jo aage ke har step maangte hain — sab se pehle fork + clone + agent setup.

### Kya kiya (proof ke saath)

| Check | Kya kiya | Proof |
|---|---|---|
| 1 Git/GitHub | Fork + clone | `origin` = Fahad-FullStackDeveloper/learn-mcp, `upstream` = panaversity/learn-mcp, branch `main...origin/main` |
| 2 Terminal | versions + env var | node v26.13.0, npm 12.2.2, git 2.56.1, wrangler 4.170.0, `$env:GIAIC_ENV` = `dev` |
| 3 TS reading | `checkStock` ke 3 sawaal | `2.5` → `.int().positive()` fail; `await` promise ka wait; 404 → `res.ok === false` |
| 4 HTTP/JSON | live `curl` | `HTTP/1.1 200 OK`, `application/json`, `"default_branch": "main"` |
| 5 SQL | query ka result predict | `Karachi Foods | 500`; `WHERE total > 100` se Lahore Traders nikal jata hai |
| 6 Secrets | rule + leak response | `.dev.vars` local (git-ignored), `wrangler secret put` production, leak → **pehle rotate** |
| 7 Agent setup | free plan me Projects/Code tab nahi | OpenCode, same folder, `AGENTS.md` rulebook; 3 sawaal ke jawab sahi |

### Teen sawaal

**Q1. Sab se ahem sabak?**
AI ka "kaam ho gaya" proof nahi hota. Proof = typecheck, tests, MCP Inspector, ya server ka asli response. Isi liye agent plan pehle deta hai aur commit main khud karta hoon.

**Q2. Kahan atka, kaise nikla?**
Claude Desktop free plan me Projects aur Code tab dono paid hain. Hal: source ka documented free route (`docs/quratulain-zero-cost-ai-workflow.md`) — OpenCode usi folder par, wahi `AGENTS.md` rules, wahi checks. Account share/jugar nahi kiya (wo ToS + privacy issue hai, aur grading me auto-fail).

**Q3. Agli dafa bina help kya karunga?**
Naya step shuru karte waqt: (a) step ka `README.md` + `AGENTS.md` ka related hissa padhna, (b) plan likhna, (c) chhote hisson me kaam, (d) har hisse ke baad check chalana, (e) commit/tag/push khud karna.

### Yaad rakhne wali 4 baatein
1. **Prompt me likha rule = permission nahi.** Asli settings/access dekho.
2. **`.dev.vars` git-ignored**; commit sirf `.dev.vars.example`; leak ho to key **rotate**, commit delete karna kaafi nahi.
3. **PR kabhi nahi** `panaversity/learn-mcp` par — kaam fork me, submit form se.
4. **Free route ke gaps chhupao nahi** — grader ko saaf gap chahiye, chhupa hua nahi.

### Honest gaps (free route)
| Paid route | Maine kya use kiya | Ye kya prove nahi karta |
|---|---|---|
| Claude project (Pro/Max) | OpenCode session, same local folder, `AGENTS.md` | Claude-project-specific test |
| Claude Code | OpenCode v2.4.4 (free models) | Model quality (covered by typecheck/tests/Inspector) |
| `/` menu se skill | `.claude/skills/` files padhi | Menu integration |
| Automatic evals (Step 17) | Requests haath se type karke result likhna | Har change par automatic run |

---

## Har naye step ka template (copy karke neeche add karo)

```markdown
## Step NN — <name>

**Date:** · **Agent:** · **Graded file:** `step-NN-<name>/NOTES.md`

### Maqsad (ek line)

### Kya banaya / kya kiya (proof ke saath)
| Kaam | Proof |
|---|---|

### Teen sawaal
**Q1. Sab se ahem sabak?**
**Q2. Kahan atka, kaise nikla?**
**Q3. Agli dafa bina help kya karunga?**

### Yaad rakhne wali baatein (3–5)

### Honest gaps (free route: kya haath se kiya / kya skip kiya)
```

> **Note:** graded reflection har step ke `NOTES.md` me bhi 3 lines me rehta hai (Learned / Hard / Next). Ye file sirf mera study journal hai.
