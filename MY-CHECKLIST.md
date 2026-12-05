# MY-CHECKLIST — my tasks (Fahad)

> Ye file mere liye hai: jo kaam sirf main kar sakta hoon.
> Rule: commit/push main khud karta hoon — grader meri history dekhta hai.
> Status: `[ ]` baaki · `[x]` ho gaya

---

## Step 00 — DONE ✅ (5 Dec 2026)

Commit `107aa33`, tag `step-00-done`, push ✅. Final notes revision: `step-00-done-v2`. Verify: apne fork ke **Tags** me dono dikhte hain.

- [x] **1.** GitHub Desktop kholo → repository `learn-mcp` select karo
- [x] **2.** **Changes** tab → ye 4 files stage karo:
      `step-00-readiness-check/NOTES.md`
      `MY-CHECKLIST.md`
      `LEARNING.md`
      `PROJECT.md`
- [x] **3.** Diff padho → Summary: `step-00: readiness check` → **Commit to main**
- [x] **4.** **History** tab → commit par right-click → **Create Tag…** → `step-00-done` → **Push origin**

**Done:** `107aa33 step-00: readiness check` · tag `step-00-done` pushed.

> ℹ️ Step 01 ke scaffold files usi commit me chale gaye the (process galti). Step 00 ungraded hai, isliye grading par asar nahi. Step 01 apni alag `step-01-done` tag se grade hoga.

---

## NEXT — Step 01 (jab aap ready ho)

Code + tests ready hain (`typecheck` ✅, `npm test` ✅ 20 concurrent calls).

- [ ] **5.** Terminal/PowerShell kholo aur chalao:
      `cd "E:\PROJECTS\Learn Panaversity\BUILD MCP\learn-mcp\step-01-hello-world"`
      `npx wrangler login`
      → browser khulega → apne **Cloudflare** account se **Allow** karo
- [ ] **6.** Phir chalao: `npm run deploy`
      → output me `https://learn-mcp-step-01.<something>.workers.dev` milega
- [ ] **7.** Woh URL yahan likh lo. Live `/mcp` URL = URL + `/mcp`
- [ ] **8.** Claude (free web/desktop) me custom connector add karo → tool `greet` chalao → screenshot `step-01-hello-world\claude.png` save karo
- [ ] **9.** ChatGPT me custom MCP server add karo → `greet` chalao → screenshot `step-01-hello-world\chatgpt.png` save karo
- [ ] **10.** `step-01-hello-world\NOTES.md` ki pehli line me live URL likho
- [ ] **11.** GitHub Desktop: commit `step-01: hello world MCP server` → tag `step-01-done` → **Push origin**

---

## HAR STEP KE BAAD (yaad rakhne ke liye)

- [ ] **HAR STEP** ke `NOTES.md` ki aakhir me 3 lines apne shabdon me: *Learned / Hard tha kaise nikle / Next on my own*
- [ ] **HAR STEP** ke baad `LEARNING.md` me us step ka session: 3 sawaal + proof + honest gaps
- [ ] Reflection lines padh ke apne shabdon me chahe to badal do — source kehta hai reflection apne shabdon me hona chahiye
- [ ] Screenshots `claude.png` + `chatgpt.png` us step ke folder me
- [ ] Commit + tag `step-NN-done` + Push (main khud)
- [ ] Upstream update lene ke liye (jab source me kuch naya aaye): GitHub par fork → **Sync fork → Update branch** → GitHub Desktop → **Fetch origin** → **Pull origin**

---

## SUBMIT (sab steps ke baad, sirf ek dafa)

- [ ] Form: https://forms.gle/u1m8F7UjDJxk3J9M6
      → fork URL: `https://github.com/Fahad-FullStackDeveloper/learn-mcp`
      → last step jo complete kiya
      → us step ka live `/mcp` URL
- [ ] **Kabhi** `panaversity/learn-mcp` par PR nahi. Sawaal ho to **issue** (bina key/password).

---

## Aap ko jo cheezein kabhi chat me nahi daalni

- [ ] `.dev.vars` ki values, API keys, connection strings, passwords — kabhi kisi AI chat me nahi
- [ ] Leak ho jaye to **pehle key rotate**, commit delete karna kaafi nahi (fork public hai)
