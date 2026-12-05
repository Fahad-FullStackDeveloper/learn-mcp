# MY-CHECKLIST — sirf aap ke kaam (Fahad)

> Ye file aap ke liye hai: jo kaam **sirf aap** kar sakte ho (main nahi kar sakta).
> Rule: agent commit/push **kabhi** nahi karta — grader aap ki history dekhta hai.
> Status: `[ ]` baaki · `[x]` ho gaya

---

## ABHI — Step 00 band karo (5 minute)

Sab files tayyar hain. Sirf ye 4 clicks:

- [ ] **1.** GitHub Desktop kholo → repository `learn-mcp` select karo
- [ ] **2.** **Changes** tab → ye 4 files stage karo (baaki ko chhodo, woh Step 01 ka kaam hai):
      `step-00-readiness-check/NOTES.md`
      `MY-CHECKLIST.md`
      `LEARNING.md`
      `PROJECT.md`
- [ ] **3.** Diff padho → Summary likho: `step-00: readiness check` → **Commit to main**
- [ ] **4.** **History** tab → us commit par right-click → **Create Tag…** → `step-00-done` → phir **Push origin**

**Ho gaya kaise pata chalega:** GitHub par apne fork me **Tags** me `step-00-done` dikhe, aur commit history me commit.

> ⚠️ `step-01-hello-world\` ke files **is commit me na daalo**. Woh Step 01 ka kaam hai, uski apni tag hogi.

---

## USKE BAAD — Step 01 (aap ka login chahiye)

Main code + tests pehle se ready kar chuka hoon (`typecheck` ✅, `npm test` ✅ 20 concurrent calls).

- [ ] **5.** Terminal/PowerShell kholo aur chalao:
      `cd "E:\PROJECTS\Learn Panaversity\BUILD MCP\learn-mcp\step-01-hello-world"`
      `npx wrangler login`
      → browser khulega → apne **Cloudflare** account se **Allow** karo
- [ ] **6.** Phir chalao: `npm run deploy`
      → output me `https://learn-mcp-step-01.<something>.workers.dev` milega
- [ ] **7.** Woh URL mujhe bhej do (main aage guide karunga). Live `/mcp` URL = URL + `/mcp`
- [ ] **8.** Claude (free web/desktop) me custom connector add karo → tool `greet` chalao → screenshot `step-01-hello-world\claude.png` save karo
- [ ] **9.** ChatGPT me custom MCP server add karo → `greet` chalao → screenshot `step-01-hello-world\chatgpt.png` save karo
- [ ] **10.** `step-01-hello-world\NOTES.md` ki pehli line me live URL likho
- [ ] **11.** GitHub Desktop: commit `step-01: hello world MCP server` → tag `step-01-done` → **Push origin**

---

## HAR STEP KE BAAD (yaad rakhne ke liye)

- [ ] **HAR STEP** ke `NOTES.md` ki aakhir me 3 lines apne shabdon me: *Learned / Hard tha kaise nikle / Next on my own*
- [ ] **HAR STEP** ke baad `LEARNING.md` me us step ka session: 3 sawaal + proof + honest gaps
- [ ] Reflection lines padh ke apne shabdon me chahe to badal do — source kehta hai learner ke apne shabdon me hon
- [ ] Screenshots `claude.png` + `chatgpt.png` us step ke folder me
- [ ] Commit + tag `step-NN-done` + Push (aap khud)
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
