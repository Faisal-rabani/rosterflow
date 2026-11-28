import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getMcpCredential, issueMcpCredential, revokeMcpCredential } from "./mcp-credentials.ts";
import { passwordActor } from "./password.ts";
import { assignmentSchema, availability, db, editDraft, generateDraft, monthSchema, restoreDraft, rosterDetails, transition, workforce, WorkspaceError } from "./rosters.ts";

export const workspace = Router();
workspace.use(async (request, response, next) => {
  try {
    response.locals.actor = await passwordActor(request.get("authorization"));
    next();
  } catch (error) { next(error); }
});

workspace.get("/mcp-token", async (_request, response) => {
  response.set("Cache-Control", "no-store").json(await getMcpCredential(response.locals.actor));
});
workspace.post("/mcp-token", async (request, response) => {
  const { canSaveDrafts } = z.object({ canSaveDrafts: z.boolean() }).parse(request.body);
  response.set("Cache-Control", "no-store").status(201).json(await issueMcpCredential(response.locals.actor, canSaveDrafts));
});
workspace.delete("/mcp-token", async (_request, response) => {
  await revokeMcpCredential(response.locals.actor);
  response.sendStatus(204);
});

workspace.get("/workforce", async (request, response) => {
  response.json(await workforce(response.locals.actor.organizationId, monthSchema.parse(request.query.month)));
});
workspace.get("/availability", async (request, response) => {
  response.json(await availability(response.locals.actor.organizationId, monthSchema.parse(request.query.month)));
});
workspace.get("/rosters", async (request, response) => {
  response.json(await db.roster.findMany({
    where: { organizationId: response.locals.actor.organizationId, month: monthSchema.parse(request.query.month) },
    orderBy: { version: "desc" }, take: 100,
  }));
});
workspace.post("/rosters", async (request, response) => {
  const { organizationId, subject } = response.locals.actor;
  response.status(201).json(await generateDraft(organizationId, subject, monthSchema.parse(request.body?.month)));
});
workspace.get("/rosters/:id", async (request, response) => {
  response.json(await rosterDetails(response.locals.actor.organizationId, request.params.id));
});
workspace.put("/rosters/:id/assignments", async (request, response) => {
  const { organizationId, subject } = response.locals.actor;
  const input = z.object({ assignments: z.array(assignmentSchema).max(5000), expected: z.array(assignmentSchema).max(5000) }).parse(request.body);
  response.json(await editDraft(organizationId, subject, request.params.id, input.assignments, input.expected));
});
workspace.post("/rosters/:id/status", async (request, response) => {
  const { organizationId, subject } = response.locals.actor;
  response.json(await transition(organizationId, subject, request.params.id, z.enum(["DRAFT", "REVIEW", "PUBLISHED"]).parse(request.body?.status)));
});
workspace.post("/rosters/:id/restore", async (request, response) => {
  const { organizationId, subject } = response.locals.actor;
  response.status(201).json(await restoreDraft(organizationId, subject, request.params.id));
});

const name = z.string().trim().min(1).max(120);
const id = z.string().min(1).max(100);
const days = z.array(z.number().int().min(0).max(6)).max(7)
  .refine((values) => new Set(values).size === values.length, "Duplicate days");

workspace.get("/settings", async (_request, response) => {
  const { organizationId } = response.locals.actor;
  const [pods, brands, employees, leave] = await Promise.all([
    db.pod.findMany({ where: { organizationId } }),
    db.brand.findMany({ where: { organizationId }, include: { processes: true } }),
    db.employee.findMany({ where: { organizationId }, include: { eligibility: true } }),
    db.leave.findMany({ where: { organizationId } }),
  ]);
  response.json({ pods, brands, employees, leave });
});

workspace.post("/pods", async (request, response) => {
  const data = z.object({ name }).parse(request.body);
  response.status(201).json(await db.pod.create({ data: { ...data, organizationId: response.locals.actor.organizationId } }));
});
workspace.patch("/pods/:id", async (request, response) => {
  const organizationId = response.locals.actor.organizationId;
  response.json(await db.pod.update({ where: { organizationId_id: { organizationId, id: request.params.id } }, data: z.object({ name }).parse(request.body) }));
});
workspace.post("/brands", async (request, response) => {
  const data = z.object({ name }).parse(request.body);
  response.status(201).json(await db.brand.create({ data: { ...data, organizationId: response.locals.actor.organizationId } }));
});
workspace.patch("/brands/:id", async (request, response) => {
  const organizationId = response.locals.actor.organizationId;
  response.json(await db.brand.update({ where: { organizationId_id: { organizationId, id: request.params.id } }, data: z.object({ name }).parse(request.body) }));
});

const processInput = z.object({
  name, brandId: id, operatingDays: days, closedDates: z.array(z.string().date()).max(500), minimumStaff: z.number().int().min(0).max(100),
}).transform(({ closedDates, ...data }) => ({ ...data, closedDates: closedDates.map((date) => new Date(date)) }));
workspace.post("/processes", async (request, response) => {
  const organizationId = response.locals.actor.organizationId;
  response.status(201).json(await db.process.create({ data: { ...processInput.parse(request.body), organizationId } }));
});
workspace.put("/processes/:id", async (request, response) => {
  const organizationId = response.locals.actor.organizationId;
  response.json(await db.process.update({ where: { organizationId_id: { organizationId, id: request.params.id } }, data: processInput.parse(request.body) }));
});

const employeeInput = z.object({ name, podId: id, weeklyOffs: days, active: z.boolean(), processIds: z.array(id).max(100) })
  .refine(({ processIds }) => new Set(processIds).size === processIds.length, "Duplicate eligibility");
workspace.post("/employees", async (request, response) => {
  const organizationId = response.locals.actor.organizationId;
  const { processIds, ...data } = employeeInput.parse(request.body);
  response.status(201).json(await db.employee.create({ data: {
    ...data, organizationId, eligibility: { createMany: { data: processIds.map((processId) => ({ processId })) } },
  }, include: { eligibility: true } }));
});
workspace.put("/employees/:id", async (request, response) => {
  const organizationId = response.locals.actor.organizationId;
  const { processIds, ...data } = employeeInput.parse(request.body);
  response.json(await db.employee.update({ where: { organizationId_id: { organizationId, id: request.params.id } }, data: {
    ...data, eligibility: { deleteMany: {}, createMany: { data: processIds.map((processId) => ({ processId })) } },
  }, include: { eligibility: true } }));
});

const leaveInput = z.object({ employeeId: id, from: z.string().date(), through: z.string().date(), approved: z.boolean() })
  .refine(({ from, through }) => from <= through, "Leave end precedes start")
  .transform(({ from, through, ...data }) => ({ ...data, from: new Date(from), through: new Date(through) }));
workspace.post("/leave", async (request, response) => {
  const organizationId = response.locals.actor.organizationId;
  response.status(201).json(await db.leave.create({ data: { ...leaveInput.parse(request.body), organizationId } }));
});
workspace.put("/leave/:id", async (request, response) => {
  const organizationId = response.locals.actor.organizationId;
  response.json(await db.leave.update({ where: { id: request.params.id, organizationId }, data: leaveInput.parse(request.body) }));
});

workspace.use((error: unknown, _request: unknown, response: import("express").Response, _next: unknown) => {
  if (error instanceof WorkspaceError) { response.status(error.status).json({ error: error.message }); return; }
  if (error instanceof z.ZodError) { response.status(400).json({ error: "Invalid input", issues: error.issues }); return; }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") { response.status(404).json({ error: "Record not found" }); return; }
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2034", "P2002", "P2003"].includes(error.code)) {
    response.status(409).json({ error: "The change conflicts with current data. Refresh before retrying." });
    return;
  }
  console.error("Workspace request failed", error instanceof Error ? error.name : "Unknown error");
  response.status(500).json({ error: "Workspace request failed" });
});
