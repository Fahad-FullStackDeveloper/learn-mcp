// The Worker's front door. It routes each part of the OAuth-protected MCP
// server to the code that should handle it:
//
//   /api/auth/*   → Better Auth (sign-in, token, consent, OAuth endpoints)
//   /.well-known/*→ Better Auth's discovery metadata (MCP clients look here)
//   /mcp          → the notes MCP server, only with a valid access token
//   /sign-in      → the page the OAuth flow sends a person to
//   /consent      → the page where a signed-in person approves a client
import { env } from "cloudflare:workers";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { requireMcpAuth } from "@better-auth/mcp";
import type { JWTPayload } from "jose";
import { auth, currentRole } from "./auth";
import { mcpHandler } from "./mcp";

type TokenClaims = JWTPayload & {
  azp?: string;
  client_id?: string;
  scope?: string;
  org_id?: string;
};

const baseURL = env.BETTER_AUTH_URL.replace(/\/$/, "");
const resource = `${baseURL}/mcp`;

function htmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Verify the signed query the OAuth flow puts on our own pages. The signature
 * proves the parameters came from our authorization server, not from whoever
 * typed the URL, so the page can trust them before showing or forwarding them.
 */
async function signedQuery(
  url: URL,
): Promise<
  | { ok: true; query: string; params: URLSearchParams }
  | { ok: false; message: string }
> {
  const query = url.searchParams.toString();
  if (!url.searchParams.get("sig")) {
    return { ok: false, message: "This page needs to be opened from a sign-in link." };
  }
  const valid = await verifyOAuthQueryParams(query, env.BETTER_AUTH_SECRET);
  if (!valid) {
    return {
      ok: false,
      message: "This sign-in link is invalid or has expired. Start again from your AI app.",
    };
  }
  return { ok: true, query, params: url.searchParams };
}

function page(title: string, body: string): Response {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${htmlEscape(title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 26rem; margin: 3rem auto; padding: 0 1rem; color: #1f2933; }
    h1 { font-size: 1.4rem; }
    label { display: block; margin: 0.75rem 0 0.25rem; font-size: 0.9rem; }
    input { width: 100%; padding: 0.5rem; box-sizing: border-box; font: inherit; }
    .row { display: flex; gap: 0.5rem; margin-top: 1rem; }
    button { padding: 0.55rem 0.9rem; font: inherit; cursor: pointer; border-radius: 6px; border: 1px solid #1f2933; background: #1f2933; color: #fff; }
    button.secondary { background: #fff; color: #1f2933; }
    .error { color: #b00020; margin-top: 1rem; }
    .muted { color: #52606d; font-size: 0.9rem; }
    ul { padding-left: 1.2rem; }
  </style>
</head>
<body>
${body}
</body>
</html>`;
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function signInPage(query: string): Response {
  return page(
    "Sign in",
    `<h1>Sign in to the notes server</h1>
<p class="muted">Your AI app sent you here to sign in. Use an account on this server.</p>
<form id="form">
  <input type="hidden" id="oauth_query" value="${htmlEscape(query)}">
  <label for="name">Your name (only needed to create an account)</label>
  <input id="name" name="name" autocomplete="name">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" autocomplete="email" required>
  <label for="password">Password (8 characters or more)</label>
  <input id="password" name="password" type="password" autocomplete="current-password" required>
  <div class="row">
    <button type="submit" data-endpoint="/api/auth/sign-in/email">Sign in</button>
    <button type="submit" class="secondary" data-endpoint="/api/auth/sign-up/email">Create account</button>
  </div>
</form>
<p class="error" id="error"></p>
<script>
  const form = document.getElementById("form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const endpoint = event.submitter?.dataset.endpoint || "/api/auth/sign-in/email";
    const body = {
      email: document.getElementById("email").value,
      password: document.getElementById("password").value,
      oauth_query: document.getElementById("oauth_query").value,
    };
    const name = document.getElementById("name").value.trim();
    if (name) body.name = name;
    const errorBox = document.getElementById("error");
    errorBox.textContent = "";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        errorBox.textContent = data.message || data.error?.message || "Sign-in failed. Check your details and try again.";
        return;
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      errorBox.textContent = "Signed in, but the AI app did not send a redirect. Start again from your AI app.";
    } catch {
      errorBox.textContent = "Could not reach the server. Try again.";
    }
  });
</script>`,
  );
}

function consentPage(query: string, params: URLSearchParams): Response {
  const clientId = params.get("client_id") ?? "An AI app";
  const scopes = (params.get("scope") ?? "").split(/\s+/).filter(Boolean);
  const scopeItems = scopes.length
    ? `<ul>${scopes.map((scope) => `<li>${htmlEscape(scope)}</li>`).join("")}</ul>`
    : `<p class="muted">This app asked for no extra scopes.</p>`;
  return page(
    "Allow access",
    `<h1>Allow this app to use your notes?</h1>
<p><strong>${htmlEscape(clientId)}</strong> wants to connect to the notes server on your behalf.</p>
<p class="muted">It asked for:</p>
${scopeItems}
<p class="muted">You can remove this access later in your account settings.</p>
<form id="form">
  <input type="hidden" id="oauth_query" value="${htmlEscape(query)}">
  <div class="row">
    <button type="submit" data-accept="true">Allow</button>
    <button type="submit" class="secondary" data-accept="false">Deny</button>
  </div>
</form>
<p class="error" id="error"></p>
<script>
  const form = document.getElementById("form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const accept = event.submitter?.dataset.accept === "true";
    const errorBox = document.getElementById("error");
    errorBox.textContent = "";
    try {
      const response = await fetch("/api/auth/oauth2/consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          accept,
          oauth_query: document.getElementById("oauth_query").value,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        errorBox.textContent = data.message || data.error?.message || "Could not record your choice. Try again.";
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      errorBox.textContent = "Could not reach the server. Try again.";
    }
  });
</script>`,
  );
}

function forbidden(message: string): Response {
  return new Response(
    JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32003, message } }),
    {
      status: 403,
      headers: { "content-type": "application/json" },
    },
  );
}

// requireMcpAuth verifies the bearer token (signature, issuer, audience and
// expiry) and answers a missing/invalid token with a 401 and the RFC 9728
// discovery header. Only a verified token reaches this handler.
const protectMcp = requireMcpAuth(
  auth,
  async (request, claims: TokenClaims) => {
    const userId = typeof claims.sub === "string" ? claims.sub : "";
    const orgId = typeof claims.org_id === "string" ? claims.org_id : "";
    if (!userId || !orgId) {
      return forbidden("Your token does not identify a user and company. Sign in again.");
    }

    // Re-read the role on every request: a removed or demoted member must
    // lose access on the very next call, not when their token expires.
    const role = await currentRole(userId, orgId);
    if (!role) {
      return forbidden("You are no longer a member of this company.");
    }

    const authInfo = {
      token: (request.headers.get("authorization") ?? "").slice("Bearer ".length),
      clientId: claims.azp ?? claims.client_id ?? "unknown",
      scopes: typeof claims.scope === "string" ? claims.scope.split(" ").filter(Boolean) : [],
      expiresAt: typeof claims.exp === "number" ? claims.exp : undefined,
      resource: new URL(resource),
      extra: { sub: userId, org_id: orgId, role },
    };

    const response = await mcpHandler.fetch(request, { authInfo });
    // Browsers hide cross-origin responses without this header; MCP clients
    // ignore it, so it is safe for both.
    response.headers.set("Access-Control-Allow-Origin", "*");
    return response;
  },
  { resource },
);

function corsPreflight(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers":
        "authorization, content-type, accept, mcp-protocol-version, mcp-session-id",
      "Access-Control-Max-Age": "86400",
    },
  });
}

export default {
  async fetch(request: Request, _env: Env, _ctx: ExecutionContext) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Discovery metadata lives above /api/auth, so let Better Auth see every
    // /.well-known request as well as its own routes.
    if (path.startsWith("/api/auth/") || path.startsWith("/.well-known/")) {
      return auth.handler(request);
    }

    if (path === "/mcp") {
      if (request.method === "OPTIONS") return corsPreflight();
      return protectMcp(request);
    }

    if (path === "/sign-in" && request.method === "GET") {
      const signed = await signedQuery(url);
      if (!signed.ok) return page("Sign-in link problem", `<h1>Sign-in link problem</h1><p class="error">${htmlEscape(signed.message)}</p>`);
      return signInPage(signed.query);
    }

    if (path === "/consent" && request.method === "GET") {
      const signed = await signedQuery(url);
      if (!signed.ok) return page("Consent link problem", `<h1>Consent link problem</h1><p class="error">${htmlEscape(signed.message)}</p>`);
      return consentPage(signed.query, signed.params);
    }

    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
