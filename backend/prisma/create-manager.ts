import { db } from "../src/workspace/rosters.ts";
import { emailSchema, hashPassword } from "../src/workspace/password.ts";

try {
  const email = emailSchema.parse(process.env.ROSTERFLOW_MANAGER_EMAIL);
  const password = process.env.ROSTERFLOW_MANAGER_PASSWORD ?? "";
  const organizationId = process.env.ROSTERFLOW_ORGANIZATION_ID ?? "rosterflow-demo";
  if (password.length < 12 || password.length > 256) throw new Error("Manager password must be between 12 and 256 characters.");
  const passwordHash = await hashPassword(password);
  await db.$transaction(async (tx) => {
    const existing = await tx.passwordAccount.findUnique({ where: { email } });
    if (existing && existing.organizationId !== organizationId) throw new Error("Email belongs to another organization.");
    await tx.organization.upsert({ where: { id: organizationId }, update: {}, create: { id: organizationId, name: "RosterFlow" } });
    const account = await tx.passwordAccount.upsert({ where: { email }, update: { passwordHash }, create: { email, organizationId, passwordHash } });
    await tx.membership.upsert({
      where: { organizationId_subject: { organizationId, subject: account.subject } }, update: {},
      create: { organizationId, subject: account.subject, role: "MANAGER" },
    });
    await tx.passwordSession.deleteMany({ where: { email } });
  }, { isolationLevel: "Serializable" });
  console.log("Manager credentials saved.");
} finally { await db.$disconnect(); }
