# Step 01 — Hello World (notes)

Live MCP URL: https://learn-mcp-step-01.fahadyousufkhakwani.workers.dev/mcp

## Kya banaya

Minimal remote MCP server: TypeScript + Cloudflare Workers, Streamable HTTP at `/mcp`.
Tools: `greet` (required `name`) aur `get_time` (optional IANA `timezone`).
Worker name: `learn-mcp-step-01`.

## Kaise chalayein / test karein

```bash
cd step-01-hello-world
npm install
npm run typecheck     # wrangler types && tsc
npm test              # 20 concurrent greet calls
npm run dev           # local /mcp
```

MCP Inspector: local endpoint `http://localhost:8787/mcp` se connect karein
(Streamable HTTP), phir `tools/list` aur `tools/call` dono test karein.

## Verify kiya gaya (3 Dec 2026)

- `npm run typecheck` → **pass** (wrangler types + tsc, zero errors)
- `npm test` → **1 passed** — 20 concurrent `tools/call` requests, har response me usi caller ka naam

## Do asli galtiyan jo pakdi aur theek ki gayin

1. SDK v2 (`@modelcontextprotocol/server@2.4.0`) me `instructions` pehle
   constructor argument me **nahi** jata - doosre `options` argument me jata hai.
   (`new McpServer({name,version}, { instructions: "..." })`). Purane v1 tutorials
   pehle argument me likhte hain - yahan woh galat hote.
2. Streamable HTTP par `tools/call` bhejne ke liye `Accept: application/json,
   text/event-stream` header zaroori hai. Iske bina server **406** deta hai.

## Stateless kaise prove hua

`createMcpHandler` module level par ek dafa banana hai; uska factory har request
ke liye naya `McpServer` banata hai. `test/stateless.spec.ts` 20 concurrent
calls bhejta hai aur har response me usi caller ka naam check karta hai - agar
server module scope me bana hota to naam mix ho jate.

## Submission checklist (source se)

- [x] Fork synced; code is step folder me
- [x] `.dev.vars.example` sirf, koi secret commit nahi
- [x] Apne Cloudflare account par deploy, `/mcp` zinda
- [x] claude.ai/Desktop me `greet` chal gaya → `claude.png`
- [x] ChatGPT custom MCP server me chal gaya → `chatgpt.png`
- [x] Is file ki pehli line live URL (upar)
- [x] Reflection: Learned / Hard / Next on my own
- [x] Tag `step-01-done`, push (aap khud, GitHub Desktop me)

Practice: 1 B, 2 D, 3 A, 4 C, 5 A, 6 C, 7 B, 8 D, 9 B, 10 C

## Reflection

1. Learned: Remote MCP server kaise banata hoon — TypeScript + Cloudflare Workers, `createMcpHandler` se tools register karna, Zod 4 schemas se input validate karna, aur Streamable HTTP par `/mcp` expose karna. deployment ke baad live URL work karta hai.

2. Hard / kaise nikla: Claude free plan mein custom connector option available nahi tha (Pro/Max chahiye), lekin MCP Inspector se server verify kiya. Baakhan ke baad doosri ID se login karke custom connector add karke greet tool call karna aur live server ko alag clients mein test karna thoda challenge tha, lekin practice se mumkin ho sakta tha.

3. Agli baar khud: Step 02 shuru karunga — Step 01 code copy karke `list_notes`, `get_note`, `create_note`, `delete_note` tools banana, phir `npm run typecheck` aur `npm test` karke deploy karunga. Practice MCQs thode hard lage lekin answers solve hain; book sections padh kar jawab dena helpful he.