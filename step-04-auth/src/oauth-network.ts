// Network boundary for Client ID Metadata Documents (CIMD).
//
// The @better-auth/cimd plugin fetches a client's metadata document from the
// URL the client uses as its client_id. That means a stranger supplies a URL
// and our Worker makes an outbound request to it. Without checks, that is a
// server-side request forgery (SSRF) hole: someone could point the URL at
// localhost, a private address or a cloud metadata endpoint.
//
// Cloudflare Workers cannot resolve a hostname and then pin the chosen IP for
// the connection, so the resolve-once/pinning guarantee CIMD asks for cannot be
// implemented here. We do the checks Workers can do: HTTPS only, no
// credentials, no fragment, a public host name, and no redirects. Redirects are
// refused because a redirect is exactly how an attacker bounces a safe-looking
// URL to a private one.
import { isPublicRoutableHost } from "@better-auth/core/utils/host";

export type ClientMetadataResourceFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

// Redirects a metadata fetch must never follow. 304 is different: it is the
// answer to a conditional revalidation (If-None-Match), not a redirect, so the
// plugin needs to see it.
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

function assertFetchableUrl(rawUrl: string): URL {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("CIMD: client metadata URL is not a valid URL.");
  }
  if (url.protocol !== "https:") {
    throw new Error("CIMD: client metadata URL must use https.");
  }
  if (url.username || url.password) {
    throw new Error("CIMD: client metadata URL must not contain credentials.");
  }
  if (url.hash) {
    throw new Error("CIMD: client metadata URL must not contain a fragment.");
  }
  if (!isPublicRoutableHost(url.hostname)) {
    throw new Error(
      "CIMD: client metadata URL must point at a public host (not localhost, a private address or an IP literal).",
    );
  }
  return url;
}

export const fetchClientMetadataResource: ClientMetadataResourceFetch = async (
  input,
  init,
) => {
  const raw = input instanceof Request ? input.url : String(input);
  const url = assertFetchableUrl(raw);

  const response = await fetch(url.toString(), {
    // Keep the caller's headers (the plugin sends If-None-Match) and method,
    // but never let a redirect be followed.
    ...init,
    redirect: "manual",
  });

  if (REDIRECT_STATUSES.has(response.status)) {
    // Cancel the body so a refused redirect cannot hold a connection open.
    await response.body?.cancel();
    throw new Error(
      `CIMD: client metadata URL redirected (HTTP ${response.status}); redirects are not allowed.`,
    );
  }
  return response;
};
