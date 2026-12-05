import { env } from "cloudflare:workers";
import {
  createExecutionContext,
  waitOnExecutionContext,
} from "cloudflare:test";
import { describe, expect, it } from "vitest";
import worker from "../src";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

function greetRequest(i: number) {
  return new IncomingRequest("http://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // Streamable HTTP requires the client to accept both response shapes.
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: i + 1,
      method: "tools/call",
      params: { name: "greet", arguments: { name: `Learner-${i}` } },
    }),
  });
}

describe("step 01 — stateless server", () => {
  it("gives 20 concurrent callers their own name back", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, async (_, i) => {
        const ctx = createExecutionContext();
        const response = await worker.fetch(greetRequest(i), env, ctx);
        await waitOnExecutionContext(ctx);
        return { status: response.status, text: await response.text() };
      }),
    );

    results.forEach((result, i) => {
      expect(result.status).toBe(200);
      expect(result.text).toContain(`Learner-${i}`);
    });
  });
});
