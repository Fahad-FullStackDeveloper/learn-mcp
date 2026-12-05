# PROJECT.md — hackathon charter (my own planning)

> Ye meri planning file hai, bootcamp-owned nahi. Graded kaam har `step-NN-*` folder me hai; yahan sirf product decision, scope aur fast-track plan hai.

## 1. Goal

Do kaam ek saath:
1. **Seekhna** — remote MCP server step-by-step, gehrai se ("jo submit karo, usay samjha bhi sako").
2. **Product banana** — ek client-ready MCP app jiski market story clear ho.

Source ka business lesson: **"Sell the work, not the software"** — software nahi, *finished work* bechna hai: kaunsi service, kis client ko, kya price per result.

## 2. Domain (final)

**Finance & Accounting Operations — Receivables & Month-End Close for small distributors.**

| Cheez | Faisla |
|---|---|
| Kyun ye domain | Har business ka cash-flow; demand zyada; `learn-ai-at-work/copperleaf/` ka data (invoices, payments, credit policy, disputes, fraud email) seedha isi par fit hai |
| Client type | Small distributor / retailer (Copperleaf-jaisa). Fictional client theek hai; real discovery optional |
| Wedge (pehla job) | **Weekly receivables pack** — uploaded CSVs se aged-debt table + reminder email **drafts** + exceptions memo |
| Market story | "Get paid faster" — cash collection, not another dashboard |

## 3. Scope

**Core (karo):**
- Remote MCP server, Streamable HTTP `/mcp`, TypeScript + Cloudflare Workers
- 2–4 ache tools (Zod 4 schemas + annotations), pehle `greet`/`get_time`, phir receivables tools
- Auth + tenant context (steps 4, 7): do companies, cross-tenant test
- Neon 3NF data + forced RLS (steps 5–6): customers / invoices / payments / policy
- Policy search (step 8, agar time mile): credit & collections policy se citations + abstention
- Ek widget (step 9): aged receivables table
- SECURITY.md + injection/authority tests (step 16)
- Tests, evals, live deploy (steps 17–18)
- Pricing + 1-page proposal + 3-min demo (steps 20–21)

**Out (fast-track me skip, sirf padho):**
- Steps 10 Skills-over-MCP, 11 Durable Objects, 12 Queues, 13 Workflows, 14 Tasks, 15 Events.
- Sirf tab implement karo jab product ki asli zaroorat ho — warna unjustified extra.

## 4. Fast-track (deadline 13 Dec 2026; aaj 5 Dec = 8 din)

| Din | Step | Target |
|---|---|---|
| ✅ Day 1 | Setup + Step 00 | 1–2 h (checks done) |
| ◐ Day 1 | Step 01 hello world | code+test done; deploy/clients baaki |
| Day 2 | Step 02 tool design | 3 h |
| Day 2 | Step 03 resources/prompts | 2 h |
| Day 3 | Step 04 auth + tenants | 4 h |
| Day 3–4 | Step 05 Neon + 3NF | 4 h |
| Day 4 | Step 06 RLS + Hyperdrive | 4 h |
| Day 4 | Step 07 multi-tenancy | 3 h |
| Day 5 | Step 08 pgvector (agar need) | sirf need par |
| Day 5 | Step 09 widget | 3 h |
| Day 5 | Step 16 security | 3 h |
| Day 5 | Step 17 tests/evals | 3 h |
| Day 5 | Step 18 deploy | 2 h |
| Day 5 | Step 19 dashboard + Step 20 pricing | 3 h (minimal) |
| Day 5 | Step 21 capstone + demo | 4 h |

Realistic total ≈ 40–45 h. Din 5 ke baad quality/evals/defence improve karo, naye features nahi.

## 5. Definition of done (har step)

- [ ] Code us step ke folder me, previous step se import nahi
- [ ] `npm run typecheck`, `npm test`, `npm run dev` chalte hain
- [ ] MCP Inspector se tool call hua
- [ ] Claude **aur** ChatGPT dono me chala, screenshots save
- [ ] `NOTES.md` pehli line live URL, aakhir me 3 reflection lines
- [ ] Secret commit nahi hua (sirf `.dev.vars.example`)
- [ ] Main step 2 minute me apne shabdon me samjha sakta hoon
- [ ] Diff khud padha, commit/tag/push khud kiya

## 6. Submission (ek dafa, sab steps ke baad)

- Form: https://forms.gle/u1m8F7UjDJxk3J9M6 — fork URL, last step, live `/mcp` URL.
- Fork: `https://github.com/Fahad-FullStackDeveloper/learn-mcp`
- Har step tag `step-NN-done`; screenshots `claude.png` + `chatgpt.png`; `NOTES.md` me live URL.
- Rubric: 10 me se **7 pass**. Auto-fail: cross-tenant leak, unrotated secret, unreachable server, copied code.
- Defence: steps 4, 8, 10, 15, 18, 21.
- Capstone: 20 me se **14 pass** + 3-min demo.
- **Kabhi** `panaversity/learn-mcp` par PR nahi; sawaal ho to issue (bina secrets).

> Daily kaam ka tracker: `MY-CHECKLIST.md` · Learning journal: `LEARNING.md`
