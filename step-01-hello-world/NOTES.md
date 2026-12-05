# Step 01 — Hello World (notes)

Live MCP URL: _pending deployment_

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
   constructor argument me **nahi** jata — doosre `options` argument me jata hai.
   (`new McpServer({name,version}, { instructions: "..." })`). Purane v1 tutorials
   pehle argument me likhte hain — yahan woh galat hote.
2. Streamable HTTP par `tools/call` bhejne ke liye `Accept: application/json,
   text/event-stream` header zaroori hai. Iske bina server **406** deta hai.

## Stateless kaise prove hua

`createMcpHandler` module level par ek dafa banana hai; uska factory har request
ke liye naya `McpServer` banata hai. `test/stateless.spec.ts` 20 concurrent
calls bhejta hai aur har response me usi caller ka naam check karta hai — agar
server module scope me bana hota to naam mix ho jate.

## Submission checklist (source se)

- [ ] Fork synced; code is step folder me
- [ ] `.dev.vars.example` sirf, koi secret commit nahi
- [ ] Apne Cloudflare account par deploy, `/mcp` zinda
- [ ] claude.ai/Desktop me `greet` chal gaya → `claude.png`
- [ ] ChatGPT custom MCP server me chal gaya → `chatgpt.png`
- [ ] Is file ki pehli line live URL (upar)
- [ ] Reflection: Learned / Hard / Next on my own
- [ ] Tag `step-01-done`, push (aap khud, GitHub Desktop me)

## Reflection

1. Learned: …
2. Hard / how I got past it: …
3. Next on my own: …
