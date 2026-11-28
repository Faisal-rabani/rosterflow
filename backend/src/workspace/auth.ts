import { createRemoteJWKSet, jwtVerify } from "jose";
import { db, WorkspaceError } from "./rosters.ts";

const issuer = process.env.OAUTH_ISSUER;
const jwksUrl = process.env.OAUTH_JWKS_URL;
const jwks = jwksUrl ? createRemoteJWKSet(new URL(jwksUrl)) : undefined;
export const mcpUrl = process.env.MCP_RESOURCE_URL;

export async function authorize(header: string | undefined, audience: string | undefined, scope: string) {
  if (!issuer || !jwks || !audience || (mcpUrl && mcpUrl === process.env.WORKSPACE_AUDIENCE)) throw new WorkspaceError(503, "OAuth is not configured");
  const match = /^Bearer (\S+)$/i.exec(header ?? "");
  if (!match) throw new WorkspaceError(401, "Bearer token required");
  const claims = await jwtVerify(match[1], jwks, {
    issuer, audience, algorithms: ["RS256", "ES256"], requiredClaims: ["exp", "sub"],
  }).then(({ payload }) => payload).catch(() => { throw new WorkspaceError(401, "Invalid access token"); });
  if (typeof claims.scope !== "string" || !claims.scope.split(" ").includes(scope)) throw new WorkspaceError(403, "Missing scope");
  const organizationId = claims.rosterflow_org;
  if (typeof organizationId !== "string" || !claims.sub) throw new WorkspaceError(403, "Missing organization membership");
  const member = await db.membership.findUnique({ where: { organizationId_subject: { organizationId, subject: claims.sub } } });
  if (!member || member.role === "EMPLOYEE") throw new WorkspaceError(403, "Manager access required");
  return { organizationId, subject: claims.sub };
}

export function protectedResource() {
  if (!issuer || !mcpUrl) return null;
  return { resource: mcpUrl, authorization_servers: [issuer], scopes_supported: ["roster:read", "roster:draft"] };
}

