import { createHash, randomBytes } from "node:crypto";
import { db, WorkspaceError } from "./rosters.ts";

type Actor = { organizationId: string; subject: string };
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const duration = 7 * 24 * 60 * 60 * 1000;

export async function issueMcpCredential(actor: Actor, canSaveDrafts: boolean) {
  const token = "rfm_" + randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + duration);
  const data = { digest: digest(token), expiresAt, canSaveDrafts };
  await db.mcpCredential.upsert({
    where: { organizationId_subject: actor },
    create: { ...actor, ...data }, update: data,
  });
  return { token, expiresAt, canSaveDrafts };
}

export async function getMcpCredential(actor: Actor) {
  return db.mcpCredential.findUnique({
    where: { organizationId_subject: actor },
    select: { expiresAt: true, canSaveDrafts: true },
  });
}

export async function revokeMcpCredential(actor: Actor) {
  await db.mcpCredential.deleteMany({ where: actor });
}

export async function mcpActor(header: string | undefined) {
  const token = /^Bearer (rfm_[\w-]{43})$/i.exec(header ?? "")?.[1];
  if (!token) throw new WorkspaceError(401, "MCP access token required");
  const credential = await db.mcpCredential.findUnique({ where: { digest: digest(token) }, include: { member: true } });
  if (!credential || credential.expiresAt.getTime() <= Date.now()) throw new WorkspaceError(401, "Invalid or expired MCP access token");
  if (credential.member.role === "EMPLOYEE") throw new WorkspaceError(403, "Manager access required");
  return credential;
}
