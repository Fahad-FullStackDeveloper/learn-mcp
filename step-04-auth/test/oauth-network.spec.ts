import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchClientMetadataResource } from "../src/oauth-network";

const DOC = "https://client.example.com/oauth/client.json";

function stubFetch(status: number) {
  const spy = vi.fn(async () => new Response(null, { status }));
  vi.stubGlobal("fetch", spy);
  return spy;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CIMD network boundary", () => {
  for (const status of [301, 302, 303, 307, 308]) {
    it(`refuses a ${status} redirect`, async () => {
      // A redirect is how an attacker bounces a public URL to a private one,
      // so every redirect answer must stop the fetch and raise an error.
      stubFetch(status);
      await expect(fetchClientMetadataResource(DOC)).rejects.toThrow(/redirect/i);
    });
  }

  it("lets 304 Not Modified through (the plugin revalidates with If-None-Match)", async () => {
    // 304 is the answer to a conditional GET, not a redirect: the plugin needs
    // to see it to keep serving the cached document.
    stubFetch(304);
    const response = await fetchClientMetadataResource(DOC, {
      headers: { "if-none-match": '"abc"' },
    });
    expect(response.status).toBe(304);
  });

  it("fetches a plain HTTPS document", async () => {
    stubFetch(200);
    const response = await fetchClientMetadataResource(DOC);
    expect(response.status).toBe(200);
  });

  it("refuses plain http", async () => {
    stubFetch(200);
    await expect(
      fetchClientMetadataResource("http://client.example.com/oauth/client.json"),
    ).rejects.toThrow(/https/i);
  });

  it("refuses credentials in the URL", async () => {
    stubFetch(200);
    await expect(
      fetchClientMetadataResource("https://user:pass@client.example.com/oauth/client.json"),
    ).rejects.toThrow(/credentials/i);
  });

  it("refuses a fragment", async () => {
    stubFetch(200);
    await expect(fetchClientMetadataResource(`${DOC}#part`)).rejects.toThrow(/fragment/i);
  });

  for (const host of [
    "localhost",
    "127.0.0.1",
    "10.0.0.5",
    "169.254.169.254",
    "metadata.google.internal",
    "[::1]",
  ]) {
    it(`refuses the private or special-use host ${host}`, async () => {
      stubFetch(200);
      await expect(
        fetchClientMetadataResource(`https://${host}/oauth/client.json`),
      ).rejects.toThrow(/public host/i);
    });
  }

  it("asks fetch not to follow redirects", async () => {
    const spy = stubFetch(200);
    await fetchClientMetadataResource(DOC);
    expect(spy).toHaveBeenCalledWith(DOC, expect.objectContaining({ redirect: "manual" }));
  });
});
