// Manual end-to-end check of the OAuth flow against a running `wrangler dev`.
//
//   npx wrangler dev --port 8790 --local
//   node scripts/check-oauth-flow.mjs
//
// It plays the part of an MCP client: register, authorize, sign in, consent,
// trade the code for a token, then call /mcp with that token. It is not part of
// `npm test` because it needs the dev server and its own local D1.
import { createHash, randomBytes } from "node:crypto";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8790";
const EMAIL = `flow-${Date.now()}@example.com`;
const PASSWORD = "password123";

let cookie = "";
async function call(path, init = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    redirect: "manual",
    headers: { ...(init.headers ?? {}), origin: BASE, ...(cookie ? { cookie } : {}) },
  });
  for (const value of response.headers.getSetCookie()) {
    cookie = value.split(";")[0];
  }
  return response;
}

function base64url(buffer) {
  return Buffer.from(buffer).toString("base64url");
}

const verifier = base64url(randomBytes(32));
const challenge = base64url(createHash("sha256").update(verifier).digest());

// 1. Register a client (the DCR fallback; CIMD clients skip this step).
const registration = await call("/api/auth/oauth2/register", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    client_name: "Flow check",
    redirect_uris: ["https://example.com/callback"],
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    scope: "openid profile email offline_access",
  }),
});
const client = await registration.json();
if (!registration.ok) throw new Error(`register failed: ${JSON.stringify(client)}`);

// 2. Authorize without a session: the server must send us to /sign-in.
const authorizeUrl = new URL(`${BASE}/api/auth/oauth2/authorize`);
authorizeUrl.search = new URLSearchParams({
  client_id: client.client_id,
  redirect_uri: "https://example.com/callback",
  response_type: "code",
  scope: "openid profile email",
  state: "state-123",
  code_challenge: challenge,
  code_challenge_method: "S256",
  // RFC 8707: naming the resource makes the provider issue a JWT access token
  // bound to /mcp (without it the token is opaque, which our verifier rejects).
  resource: `${BASE}/mcp`,
}).toString();
const authorize = await call(authorizeUrl.pathname + authorizeUrl.search);
const authorizeBody = authorize.headers.get("location") ? null : await authorize.json().catch(() => null);
const signInLocation = authorize.headers.get("location") ?? authorizeBody?.url ?? null;
if (!signInLocation?.startsWith("/sign-in?")) {
  throw new Error(`authorize did not redirect to /sign-in: ${authorize.status} ${signInLocation}`);
}
const oauthQuery = new URL(signInLocation, BASE).searchParams.toString();
console.log("authorize -> /sign-in with a signed query: ok");

// 3. The sign-in page renders.
const signInPage = await call(`/sign-in?${oauthQuery}`);
if (signInPage.status !== 200) throw new Error(`sign-in page failed: ${signInPage.status}`);
console.log("sign-in page: ok");

// 4. Create the account and continue the OAuth flow in one request.
const signUp = await call("/api/auth/sign-up/email", {
  method: "POST",
  headers: { "content-type": "application/json", accept: "text/html" },
  body: JSON.stringify({ name: "Flow User", email: EMAIL, password: PASSWORD, oauth_query: oauthQuery }),
});
const signUpBody = signUp.headers.get("location") ? null : await signUp.json().catch(() => null);
const nextLocation = signUp.headers.get("location") ?? signUpBody?.url ?? null;
if (signUp.status >= 400) throw new Error(`sign-up failed: ${signUp.status} ${JSON.stringify(signUpBody)}`);
if (!nextLocation) throw new Error(`sign-up did not continue the flow: ${signUp.status}`);
console.log(`sign-up -> ${nextLocation.startsWith("/consent") ? "/consent" : nextLocation}: ok`);

// 5. Consent: render the page, then accept.
const consentUrl = new URL(nextLocation, BASE);
const consentPage = await call(consentUrl.pathname + consentUrl.search);
if (consentPage.status !== 200) throw new Error(`consent page failed: ${consentPage.status}`);
const consent = await call("/api/auth/oauth2/consent", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ accept: true, oauth_query: consentUrl.searchParams.toString() }),
});
const consentBody = await consent.json();
if (!consent.ok) throw new Error(`consent failed: ${JSON.stringify(consentBody)}`);
const callback = new URL(consentBody.url);
const code = callback.searchParams.get("code");
if (!code) throw new Error(`no authorization code: ${consentBody.url}`);
console.log("consent -> authorization code: ok");

// 6. Trade the code for a token.
const tokenResponse = await call("/api/auth/oauth2/token", {
  method: "POST",
  headers: { "content-type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: "https://example.com/callback",
    client_id: client.client_id,
    code_verifier: verifier,
  }).toString(),
});
const tokenBody = await tokenResponse.json();
if (!tokenResponse.ok) throw new Error(`token failed: ${JSON.stringify(tokenBody)}`);
if (typeof tokenBody.access_token !== "string") {
  throw new Error(`token response had no access_token: ${JSON.stringify(tokenBody)}`);
}
const claims = (() => {
  const part = String(tokenBody.access_token).split(".")[1];
  return part ? JSON.parse(Buffer.from(part, "base64url").toString()) : {};
})();
console.log("token: ok, org_id =", claims.org_id, "sub =", claims.sub);

// 7. Use the token on /mcp.
const mcp = await call("/mcp", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    authorization: `Bearer ${tokenBody.access_token}`,
  },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
});
const text = await mcp.text();
if (mcp.status !== 200 || !text.includes("list_company_members")) {
  throw new Error(`mcp call failed: ${mcp.status} ${text.slice(0, 300)}`);
}
console.log("MCP tools/list with the issued token: ok");
console.log("\nFull OAuth flow passed.");
