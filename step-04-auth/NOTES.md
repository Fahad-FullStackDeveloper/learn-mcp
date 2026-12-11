# Step 04 — Auth with Better Auth and D1

## Live server

- `/mcp` URL: `https://learn-mcp-step-04.fahadyousufkhakwani.workers.dev/mcp`

## Data saving (mobile data / bandwidth) — standing requirement

> Learner's note: **"data saving" means working while keeping mobile data safe** — spend as little internet data as possible on this step, and keep it that way in the steps that follow.

Rules I keep while working on this step:

- [ ] **No new dependencies unless the step truly needs them.** Reuse what is already installed (`wrangler`, `vitest`, `zod`, `agents`, `typescript`). Every install downloads a fresh package tree.
- [ ] **Never re-run `npm install` / `npm ci`** while `node_modules` exists and `package.json` has not changed.
- [ ] **Test on the machine, not in the cloud.** `npm run dev`, `npm test` and `npm run typecheck` run locally and use no mobile data.
- [ ] **Deploy once, at the end**, after the step is built and tested — not after every small edit. Each `wrangler deploy` uploads the bundle.
- [ ] **Use local tools.** `npx wrangler …` resolves the copy in `node_modules` first, so nothing is downloaded from the registry again.
- [ ] **Cloud calls stay small and rare.** `kv namespace create`, `d1 create`, `d1 migrations apply`, `secret put` are tiny JSON requests; do each once and note the result here so it is never repeated.
- [ ] **No big downloads or exports without need.** A D1 export is done only when a database is being retired, and then only once.
- [ ] **Keep terminal output short.** Read the last lines of a command's output instead of streaming long logs.

## Data safety (also applies)

- [ ] **Own resources per step.** Step 04 uses `learn-mcp-step-04-notes` (KV) and its own `learn-mcp-step-04-auth` (D1); it never reads or writes step-03's data.
- [ ] **No destructive action without a backup and my approval** — no KV bulk delete, no `wrangler delete`, no `DROP TABLE`.
- [ ] **Notes live in Workers KV**, never in a Worker's memory, and keys are built from the verified token: `org:<orgId>:user:<userId>:note:<noteId>`.
- [ ] **Secrets stay out of Git.** `BETTER_AUTH_SECRET` in `.dev.vars` locally and a Wrangler secret when deployed; only `.dev.vars.example` with placeholders is committed.
- [ ] **Earlier steps keep working.** Step-03's server and data stay untouched and readable.

## Plan — auth (README instruction 2)

Built from the build-mcp-server skill's `references/auth.md` plus this step's prompts. The skill describes spec 2025-11-25 and SDK v1; this step follows spec **2026-07-28** and SDK v2 (`@modelcontextprotocol/server`), so the step wins where they differ.

**Pieces**

1. `src/auth.ts` — Better Auth instance over D1 (`env.AUTH_DB`):
   - `mcp()` from `@better-auth/mcp` — the OAuth authorization server itself (so no separate `oauthProvider()`)
   - `cimd()` from `@better-auth/cimd` — Client ID Metadata Documents, the preferred client identification
   - `jwt()` — signed access tokens
   - `organization()` — company (tenant) and roles `member` / `admin`
2. Routing in `src/index.ts`:
   - `/api/auth/*` → Better Auth
   - `/.well-known/oauth-protected-resource` → tells a client where the authorization server is
   - `/.well-known/oauth-authorization-server` → AS metadata, `client_id_metadata_document_supported: true`
   - `/mcp` → **401 + `WWW-Authenticate`** without a valid token; the MCP handler only runs with one
3. Identity per request, from the verified token: `userId`, `orgId`, and the role re-read from the membership table on every call (never frozen in the token, never taken from tool arguments).
4. First sign-in creates a personal company and makes that user its `admin`.
5. Schema: `npx auth generate` → SQL → `wrangler d1 execute --remote --file`.
6. Secrets: `.dev.vars` locally, `wrangler secret put BETTER_AUTH_SECRET` when deployed, `.dev.vars.example` committed with placeholders.

**Choices**

- Base URL: `workers.dev` (`https://learn-mcp-step-04.<subdomain>.workers.dev`), no custom domain.
- Dynamic Client Registration kept **on** as the fallback the spec still allows; CIMD is preferred.
- Notes stay in KV; D1 holds auth data only.

**Data saving:** confirm exact packages, versions and the D1 adapter from the docs first, then install everything in one `npm install`.

## Progress log

- [x] Copied step-03 code into `step-04-auth/` (name changes: `learn-mcp-step-04`, server name, `compatibility_date` 2026-12-09)
- [x] `npm install`, typecheck and tests pass (6 tests)
- [x] Created step-04's own KV namespace `learn-mcp-step-04-notes` (id `c69f80c6de184e8aa9895d19c0964198`); step-03's namespace is untouched
- [x] Created the D1 auth database `learn-mcp-step-04-auth` (id `02f8ce03-3ecd-4b61-a4f0-648288c9c164`, APAC) and bound it as `AUTH_DB`; no schema yet (waits for the plugins)
- [x] Wrote `src/auth.ts` (mcp + cimd + jwt + organization), the CIMD network boundary `src/oauth-network.ts`, the auth-aware notes server `src/mcp.ts`, and the router plus sign-in/consent pages in `src/index.ts`
- [x] Updated the tests: 27 passing (user/company isolation, admin-only tool, live role re-check, CIMD redirect/SSRF rules)
- [x] Generated Better Auth's SQL schema with local `node:sqlite` (offline fallback script `scripts/generate-schema.mjs`, outputs `migrations/0001_auth.sql`) and applied it to D1 (`wrangler d1 execute --remote --file`)
- [x] Verified the whole OAuth flow locally with `scripts/check-oauth-flow.mjs` against `wrangler dev`: register → authorize → `/sign-in` → sign-up → `/consent` → code → token (JWT with `org_id`) → `/mcp` `tools/list` returns 200
- [x] Deployed once to `learn-mcp-step-04`; production discovery metadata and the 401 challenge on `/mcp` both work
- [x] Set `BETTER_AUTH_SECRET` as a Wrangler secret (the same value as local `.dev.vars`); no secret is in Git
- [x] Sign in from claude.ai / Claude Desktop and from ChatGPT, take screenshots (`claude.png`, `chatgpt.png`)
- [ ] Record the project defence
- [x] Practice questions answered in one line, then the reflection

Practice: 1 B, 2 C, 3 D, 4 A, 5 B, 6 C, 7 A, 8 D, 9 C, 10 A, 11 B, 12 D, 13 C, 14 B, 15 A

## What the auth code does

- `src/auth.ts` — one Better Auth instance over `env.AUTH_DB`:
  - `mcp()` is the OAuth authorization server (no separate `oauthProvider()`), with `resource = <baseURL>/mcp`, CIMD preferred and DCR kept as fallback.
  - `cimd()` fetches client metadata through `src/oauth-network.ts` with `metadataProfile: "mcp-2026-07-28"`.
  - `jwt()` signs access tokens; `disabledPaths: ["/token"]` leaves only the MCP plugin's token endpoint.
  - `organization({ creatorRole: "admin" })` models companies and roles.
  - `databaseHooks.user.create.after` creates a personal company (`personal-<userId>`) for every new user.
  - `customAccessTokenClaims` adds `org_id` to the token.
- `src/index.ts` — `/api/auth/*` and `/.well-known/*` go to `auth.handler`; `/mcp` goes through `requireMcpAuth`; `/sign-in` and `/consent` are small server-rendered pages.
- On every `/mcp` request the router builds the user, company and role from the **verified token**, then re-reads the role from the `member` table before calling the MCP handler. A removed/demoted member is refused on the next call.
- Notes keys are `org:<orgId>:user:<userId>:note:<noteId>`; `list_notes` lists only the caller's prefix. `list_company_members` checks `role === "admin"` inside the handler, so hiding it from the tool list is not the protection.

## Security review (README instruction 8)

- **Token validation:** `requireMcpAuth` checks signature (JWKS), issuer, audience (`/mcp`) and expiry, and requires `azp`. Tokens without a `resource` binding are opaque and are rejected — MCP clients send `resource`, which is why the local flow test includes it.
- **Identity:** company and user come only from the token; no tool takes an `orgId` or `userId` argument.
- **Redirects:** no redirect URI is followed by our code. Better Auth's OAuth provider validates exact registered redirect URIs; the CIMD fetcher refuses 301/302/303/307/308 and lets 304 through, with tests for every case.
- **SSRF:** CIMD fetches are HTTPS-only, credential-free, fragment-free and public-host-only (localhost, private ranges, link-local and IP literals are refused). Cloudflare Workers cannot pin a DNS answer, so this is the strongest check the runtime allows; it is documented in `src/oauth-network.ts`.
- **Secrets:** `BETTER_AUTH_SECRET` is a Wrangler secret in production and a git-ignored `.dev.vars` locally; `.dev.vars.example` has placeholders only.
- **CORS:** `/mcp` returns `Access-Control-Allow-Origin: *` because MCP clients are not browsers and the endpoint is protected by the bearer token, not by cookies. No other route sends CORS headers.
- **Known warning:** Better Auth's OAuth provider tries to seed its `oauthResource` row at module startup; Workers disallow D1 I/O in global scope, so it logs one error and retries on the first request. The local end-to-end flow and the deployed discovery endpoints both work.

## Optional SSO and Enterprise-Managed Authorization (README instruction 9)

- **SSO** answers “who is this person?” through the company’s own identity provider (OIDC or SAML). Our server still decides the person’s company and role. Adding it is the optional `@better-auth/sso` plugin; I did not install it here (optional, and it would download another package).
- **Enterprise-Managed Authorization** goes further: the company’s identity provider authorizes the connector once for its employees, so nobody clicks a consent screen. To accept an ID-JAG our auth server would verify it against the IdP’s published keys, check issuer, audience and expiry, map its subject (and email for existing accounts) to a user and company, then issue our own token. The local Check passed on the parts that are built; EMA itself is not built here (optional, and it needs an IdP to test).

## Cloud resources created (so nothing is made twice)

| Resource | Name | Id | When |
|---|---|---|---|
| KV namespace | `learn-mcp-step-04-notes` | `c69f80c6de184e8aa9895d19c0964198` | copy step |
| D1 database | `learn-mcp-step-04-auth` | `02f8ce03-3ecd-4b61-a4f0-648288c9c164` | README instruction 3 |

## Reflection (three lines, at the end)

- What I learned: Better Auth's `mcp()` plugin is itself the OAuth server, so no separate `oauthProvider()` is needed; D1 stores users/sessions/clients, and every MCP token carries `org_id` so tools know the caller's company from the verified token, never from tool arguments.
- What was hard, and how I got past it: Wiring the CIMD fetcher to refuse redirects while letting 304 through, and getting the sign-in → consent → token → `/mcp` flow to work end-to-end; solved by reading the package typings and testing locally with `wrangler dev` before deploying once.
- What I will learn next on my own: SSO with `@better-auth/sso` so company staff can sign in with their own identity provider, and then Neon + row-level security in step 05.
