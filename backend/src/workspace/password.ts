import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { db, WorkspaceError } from "./rosters.ts";

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}
const lifetime = 60 * 60 * 8;
const dummySalt = randomBytes(16).toString("hex");

let concurrent = 0;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + (await derive(password, salt)).toString("hex");
}

function bearer(header?: string) {
  const token = /^Bearer ([\w-]{43})$/.exec(header ?? "")?.[1];
  if (!token) throw new WorkspaceError(401, "Sign in again.");
  return digest(token);
}

export async function passwordActor(header?: string) {
  const session = await db.passwordSession.findUnique({ where: { digest: bearer(header) }, include: { account: true } });
  if (!session || session.expiresAt <= new Date()) throw new WorkspaceError(401, "Sign in again.");
  const { organizationId, subject } = session.account;
  const member = await db.membership.findUnique({ where: { organizationId_subject: { organizationId, subject } } });
  if (!member || member.role === "EMPLOYEE") throw new WorkspaceError(403, "Manager access required.");
  return { organizationId, subject };
}

async function issueSession(tx: Prisma.TransactionClient, email: string, now: number) {
  const token = randomBytes(32).toString("base64url");
  await tx.passwordSession.create({ data: { digest: digest(token), email, expiresAt: new Date(now + lifetime * 1000) } });
  return { token, lifetime };
}

export const sessions = Router();
sessions.post("/signup", async (request, response) => {
  const input = z.object({ email: emailSchema, password: z.string().min(12).max(256) }).safeParse(request.body);
  if (!input.success) { response.sendStatus(400); return; }
  const { email, password } = input.data;
  if (concurrent >= 4) { response.sendStatus(503); return; }
  concurrent++;
  try {
    const passwordHash = await hashPassword(password);
    const session = await db.$transaction(async (tx) => {
      const organization = await tx.organization.create({ data: { name: "My workspace" } });
      const account = await tx.passwordAccount.create({ data: { email, passwordHash, organizationId: organization.id } });
      await tx.membership.create({ data: { organizationId: organization.id, subject: account.subject, role: "MANAGER" } });
      await tx.loginAttempt.deleteMany({ where: { key: digest(email) } });
      return issueSession(tx, email, Date.now());
    });
    response.set("Cache-Control", "no-store").status(201).json(session);
  } catch (error) {
    response.sendStatus(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" ? 409 : 503);
  } finally { concurrent--; }
});

sessions.post("/", async (request, response) => {
  const input = z.object({ email: emailSchema, password: z.string().min(1).max(256) }).safeParse(request.body);
  if (!input.success) { response.sendStatus(401); return; }
  const { email, password } = input.data;
  if (concurrent >= 4) { response.sendStatus(503); return; }
  concurrent++;
  try {
    const key = digest(email);
    const account = await db.passwordAccount.findUnique({ where: { email } });
    const [salt, hash] = account?.passwordHash.split(":") ?? [dummySalt, "00".repeat(64)];
    const actual = await derive(password, salt);
    const valid = timingSafeEqual(actual, Buffer.from(hash, "hex")) && account;
    const result = await db.$transaction(async (tx) => {
      // Serializes attempts for this email across backend instances.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
      const now = Date.now();
      const previous = await tx.loginAttempt.findUnique({ where: { key } });
      const active = previous && previous.expiresAt.getTime() > now ? previous : null;
      if (active?.lockedUntil && active.lockedUntil.getTime() > now) {
        return { seconds: Math.ceil((active.lockedUntil.getTime() - now) / 1000) };
      }
      if (valid) {
        const latest = await tx.passwordAccount.findUnique({ where: { email } });
        const member = await tx.membership.findUnique({ where: {
          organizationId_subject: { organizationId: valid.organizationId, subject: valid.subject },
        } });
        if (latest?.passwordHash === valid.passwordHash && member && member.role !== "EMPLOYEE") {
          await tx.loginAttempt.deleteMany({ where: { key } });
          return { session: await issueSession(tx, email, now) };
        }
      }
      const failures = (active?.failures ?? 0) + 1;
      const strikes = active?.strikes ?? 0;
      const locked = failures >= 5;
      const seconds = locked ? (strikes ? 600 : 300) : 0;
      const data = { failures: locked ? 0 : failures, strikes: locked ? Math.min(strikes + 1, 2) : strikes,
        lockedUntil: locked ? new Date(now + seconds * 1000) : null, expiresAt: new Date(now + 86400000) };
      await tx.loginAttempt.upsert({ where: { key }, create: { key, ...data }, update: data });
      return { seconds };
    });
    if (result.session) response.set("Cache-Control", "no-store").json(result.session);
    else if (result.seconds) response.set("Retry-After", String(result.seconds)).sendStatus(429);
    else response.sendStatus(401);
  } catch {
    response.sendStatus(503);
  } finally { concurrent--; }
});

sessions.delete("/", async (request, response) => {
  try {
    await db.passwordSession.deleteMany({ where: { digest: bearer(request.get("authorization")) } });
    response.sendStatus(204);
  } catch (error) { response.sendStatus(error instanceof WorkspaceError ? error.status : 503); }
});



