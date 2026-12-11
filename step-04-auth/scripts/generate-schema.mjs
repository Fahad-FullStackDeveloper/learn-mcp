// Offline fallback for `npx auth generate`.
//
// Better Auth's CLI needs a database to inspect, and our real database is a
// Cloudflare D1 binding that only exists inside the Worker. This script builds
// the same Better Auth options over an empty in-memory SQLite database
// (`node:sqlite`, built into Node 22+) and prints the SQL that the CLI would
// print. Apply the output with:
//
//   npx wrangler d1 execute learn-mcp-step-04-auth --remote --file migrations/0001_auth.sql
//
// Run from the step folder:  node scripts/generate-schema.mjs
import { DatabaseSync } from "node:sqlite";
import { getMigrations } from "better-auth/db/migration";
import { jwt, organization } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";

const database = new DatabaseSync(":memory:");

const config = {
  database,
  secret: "offline-schema-generation-only-not-a-real-secret",
  baseURL: "http://localhost:8787",
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  disabledPaths: ["/token"],
  plugins: [
    jwt({ disableSettingJwtHeader: true }),
    organization({ creatorRole: "admin" }),
    mcp({
      loginPage: "/sign-in",
      consentPage: "/consent",
      resource: "http://localhost:8787/mcp",
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: "infer",
      customAccessTokenClaims: async () => ({ org_id: null }),
    }),
    cimd({
      fetchClientMetadataResource: async () => new Response(null, { status: 304 }),
      metadataProfile: "mcp-2026-07-28",
    }),
  ],
};

const { compileMigrations } = await getMigrations(config);
process.stdout.write(await compileMigrations());
