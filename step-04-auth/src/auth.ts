// Better Auth is the authorization server for this MCP server.
//
// It runs inside the Worker, stores users, sessions and OAuth clients in D1
// (`env.AUTH_DB`), and issues the bearer tokens that /mcp checks. `mcp()` is
// itself the OAuth provider, so we do NOT add `oauthProvider()` as well.
import { betterAuth } from "better-auth";
import { jwt, organization } from "better-auth/plugins";
import { cimd } from "@better-auth/cimd";
import { mcp } from "@better-auth/mcp";
import { env } from "cloudflare:workers";
import { fetchClientMetadataResource } from "./oauth-network";

// The token audience: this Worker's own /mcp URL. It must be absolute, so it
// is built from the base URL (localhost while developing, the workers.dev
// origin once deployed).
const baseURL = env.BETTER_AUTH_URL.replace(/\/$/, "");
const resource = `${baseURL}/mcp`;

export const auth = betterAuth({
  database: env.AUTH_DB,
  secret: env.BETTER_AUTH_SECRET,
  baseURL,
  // Email + password is the sign-in the OAuth consent flow sends people to.
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  // The MCP plugin issues its own access tokens; the generic /token endpoint
  // is not wanted and would be a second way to get one.
  disabledPaths: ["/token"],
  plugins: [
    // Signed access tokens. The JWT plugin's own header is off because MCP
    // expects bearer tokens, not a session cookie header.
    jwt({ disableSettingJwtHeader: true }),
    // Companies (tenants) and roles. The creator of a company is its admin.
    organization({ creatorRole: "admin" }),
    mcp({
      loginPage: "/sign-in",
      consentPage: "/consent",
      resource,
      // CIMD (URL client IDs) is preferred; keep dynamic registration as the
      // fallback the 2026-07-28 spec still allows for older clients.
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: "infer",
      // Put the company on the token so tool calls get their tenant from the
      // verified token instead of from a tool argument.
      customAccessTokenClaims: async ({ user }) => ({
        org_id: user ? await personalOrgId(user.id) : null,
      }),
    }),
    cimd({
      fetchClientMetadataResource,
      metadataProfile: "mcp-2026-07-28",
    }),
  ],
  databaseHooks: {
    user: {
      create: {
        // Every user belongs to a company. A first sign-in creates a personal
        // company and makes the user its admin. This is a server-only action
        // (body.userId), so no session or consent is needed here.
        after: async (user) => {
          await auth.api.createOrganization({
            body: {
              name: `${user.name || user.email}'s company`,
              slug: `personal-${user.id}`,
              userId: user.id,
            },
          });
        },
      },
    },
  },
});

// The user's company for now is their personal company. Later steps let a
// user hold several; then the company chosen when connecting is used instead.
export async function personalOrgId(userId: string): Promise<string | null> {
  const context = await auth.$context;
  const member = await context.adapter.findOne<{ organizationId: string }>({
    model: "member",
    where: [{ field: "userId", value: userId }],
  });
  return member?.organizationId ?? null;
}

export type CompanyMember = {
  userId: string;
  name: string;
  email: string;
  role: string;
};

// Read a company's people for the admin-only tool. Names and emails come
// from the user table; roles from the membership table.
export async function listCompanyMembers(
  organizationId: string,
): Promise<CompanyMember[]> {
  const context = await auth.$context;
  const members = await context.adapter.findMany<{ userId: string; role: string }>({
    model: "member",
    where: [{ field: "organizationId", value: organizationId }],
    limit: 200,
  });
  return Promise.all(
    members.map(async (member) => {
      const user = await context.internalAdapter.findUserById(member.userId);
      return {
        userId: member.userId,
        name: user?.name ?? "",
        email: user?.email ?? "",
        role: member.role,
      };
    }),
  );
}

// Membership and role are re-read from the database on every request, so a
// removed or demoted member loses access on the very next call.
export async function currentRole(
  userId: string,
  organizationId: string,
): Promise<string | null> {
  const context = await auth.$context;
  const member = await context.adapter.findOne<{ role: string }>({
    model: "member",
    where: [
      { field: "userId", value: userId },
      { field: "organizationId", value: organizationId },
    ],
  });
  return member?.role ?? null;
}
