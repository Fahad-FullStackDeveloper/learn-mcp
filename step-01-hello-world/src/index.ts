import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

// A fresh server is built for EVERY request (2026-07-28 spec: no sessions).
// Nothing about a request is kept in module scope.
function createServer() {
  const server = new McpServer(
    { name: "learn-mcp-step-01", version: "0.1.0" },
    {
      instructions:
        "Use greet to greet a person by name, and get_time for the current time in an IANA timezone.",
    },
  );

  server.registerTool(
    "greet",
    {
      description: "Return a friendly greeting for the given name.",
      inputSchema: z.object({
        name: z.string().min(1).describe("The name to greet"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ name }) => ({
      content: [{ type: "text", text: `Hello, ${name}!` }],
    }),
  );

  server.registerTool(
    "get_time",
    {
      description:
        "Return the current date and time. Pass an IANA timezone such as Asia/Karachi; defaults to UTC.",
      inputSchema: z.object({
        timezone: z
          .string()
          .min(1)
          .optional()
          .describe("IANA timezone, e.g. Asia/Karachi"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ timezone }) => {
      const tz = timezone ?? "UTC";
      try {
        const now = new Intl.DateTimeFormat("en-GB", {
          timeZone: tz,
          dateStyle: "full",
          timeStyle: "medium",
        }).format(new Date());
        return { content: [{ type: "text", text: `${now} (${tz})` }] };
      } catch {
        // Recoverable error: the model can correct the timezone and retry.
        return {
          content: [{ type: "text", text: `Unknown IANA timezone: ${tz}` }],
          isError: true,
        };
      }
    },
  );

  return server;
}

// The handler is created ONCE at module level. The factory inside it creates
// a new McpServer per request, so no state is shared between calls.
const handler = createMcpHandler(createServer);

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
