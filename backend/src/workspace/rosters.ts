import { PrismaClient, Prisma } from "@prisma/client";
import { z } from "zod";

export const db = new PrismaClient();
export const monthSchema = z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/);
export const assignmentSchema = z.object({
  employeeId: z.string().min(1).max(100), processId: z.string().min(1).max(100),
  date: z.string().date(),
});
type AssignmentInput = z.infer<typeof assignmentSchema>;

export class WorkspaceError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export async function workforce(organizationId: string, month: string, client: Prisma.TransactionClient = db) {
  const start = new Date(month + "-01");
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const [employees, processes] = await Promise.all([
    client.employee.findMany({ where: { organizationId, active: true }, orderBy: { id: "asc" },
      include: { pod: true, eligibility: true, leave: { where: { approved: true, from: { lt: end }, through: { gte: start } }, select: { from: true, through: true } } } }),
    client.process.findMany({ where: { organizationId }, orderBy: { id: "asc" }, include: { brand: true } }),
  ]);
  return { employees, processes };
}

function inspect(month: string, data: Awaited<ReturnType<typeof workforce>>, assignments: AssignmentInput[]) {
  const shifts = new Map<string, { date: string; processId: string; required: number; eligible: string[]; staffed: number }>();
  const date = new Date(month + "-01");
  while (date.toISOString().startsWith(month)) {
    const day = date.toISOString().slice(0, 10);
    for (const process of data.processes) {
      if (!process.operatingDays.includes(date.getUTCDay()) || process.closedDates.some((closed) => closed.getTime() === date.getTime())) continue;
      const eligible = data.employees.filter((employee) =>
        !employee.weeklyOffs.includes(date.getUTCDay()) &&
        !employee.leave.some((leave) => leave.from <= date && leave.through >= date) &&
        employee.eligibility.some((entry) => entry.processId === process.id)).map((employee) => employee.id);
      shifts.set(day + ":" + process.id, { date: day, processId: process.id, required: process.minimumStaff, eligible, staffed: 0 });
    }
    date.setUTCDate(date.getUTCDate() + 1);
  }
  const booked = new Set<string>();
  const conflicts: { assignment: AssignmentInput; reason: string }[] = [];
  for (const assignment of assignments) {
    const shift = shifts.get(assignment.date + ":" + assignment.processId);
    const key = assignment.date + ":" + assignment.employeeId;
    const reason = !shift ? "Shift does not operate on this date" :
      !shift.eligible.includes(assignment.employeeId) ? "Employee is unavailable or ineligible" :
      booked.has(key) ? "Employee is already assigned on this date" : undefined;
    if (reason) conflicts.push({ assignment, reason });
    else if (shift) { booked.add(key); shift.staffed++; }
  }
  return { shifts: [...shifts.values()], conflicts };
}

export async function saveDraft(organizationId: string, subject: string, month: string, assignments: AssignmentInput[], source: string) {
  return db.$transaction(async (tx) => {
    const staffing = await workforce(organizationId, month, tx);
    const report = inspect(month, staffing, assignments);
    if (report.conflicts.length) throw new WorkspaceError(422, "Invalid assignments: " + report.conflicts.map(({ reason }) => reason).join("; "));
    const previous = await tx.roster.findFirst({ where: { organizationId, month }, orderBy: { version: "desc" } });
    const roster = await tx.roster.create({
      data: { organizationId, month, source, version: (previous?.version ?? 0) + 1 },
    });
    await tx.assignment.createMany({ data: assignments.map((entry) => ({
      ...entry, date: new Date(entry.date), organizationId, rosterId: roster.id,
    })) });
    await tx.rosterEvent.create({ data: { organizationId, rosterId: roster.id, subject, action: "CREATE_DRAFT", details: { source } } });
    return { roster, gaps: report.shifts.filter((shift) => shift.staffed < shift.required) };
  }, { isolationLevel: "Serializable" });
}

export async function rosterDetails(organizationId: string, id: string) {
  const roster = await db.roster.findUnique({ where: { organizationId_id: { organizationId, id } }, include: { assignments: true } });
  if (!roster) throw new WorkspaceError(404, "Roster not found");
  const assignments = roster.assignments.map(({ employeeId, processId, date }) => ({ employeeId, processId, date: date.toISOString().slice(0, 10) }));
  const report = inspect(roster.month, await workforce(organizationId, roster.month), assignments);
  return { roster, gaps: report.shifts.filter((shift) => shift.staffed < shift.required), conflicts: report.conflicts };
}

export async function transition(organizationId: string, subject: string, id: string, target: "DRAFT" | "REVIEW" | "PUBLISHED") {
  return db.$transaction(async (tx) => {
    const roster = await tx.roster.findUnique({ where: { organizationId_id: { organizationId, id } }, include: { assignments: true } });
    if (!roster) throw new WorkspaceError(404, "Roster not found");
    if (roster.status !== (target === "REVIEW" ? "DRAFT" : "REVIEW")) throw new WorkspaceError(409, "Invalid roster status transition");
    const report = inspect(roster.month, await workforce(organizationId, roster.month, tx), roster.assignments.map((entry) => ({ ...entry, date: entry.date.toISOString().slice(0, 10) })));
    if (target === "PUBLISHED" && (!report.shifts.length || report.conflicts.length || report.shifts.some((shift) => shift.staffed < shift.required))) {
      throw new WorkspaceError(422, "Resolve coverage gaps and assignment conflicts before publishing");
    }
    if (target === "PUBLISHED") {
      const published = await tx.roster.findMany({ where: { organizationId, month: roster.month, status: "PUBLISHED" } });
      for (const previous of published) {
        await tx.roster.update({ where: { id: previous.id }, data: { status: "SUPERSEDED" } });
        await tx.rosterEvent.create({ data: { organizationId, rosterId: previous.id, subject, action: "SUPERSEDED", details: { replacementId: id } } });
      }
    }
    await tx.rosterEvent.create({ data: { organizationId, rosterId: id, subject, action: target, details: {} } });
    return tx.roster.update({ where: { id }, data: { status: target } });
  }, { isolationLevel: "Serializable" });
}

export async function availability(organizationId: string, month: string) {
  return inspect(month, await workforce(organizationId, month), []).shifts;
}

export async function editDraft(organizationId: string, subject: string, id: string, assignments: AssignmentInput[], expected: AssignmentInput[]) {
  return db.$transaction(async (tx) => {
    const roster = await tx.roster.findUnique({ where: { organizationId_id: { organizationId, id } } });
    if (!roster) throw new WorkspaceError(404, "Roster not found");
    if (roster.status !== "DRAFT") throw new WorkspaceError(409, "Only drafts can be edited");
    const report = inspect(roster.month, await workforce(organizationId, roster.month, tx), assignments);
    if (report.conflicts.length) throw new WorkspaceError(422, report.conflicts[0].reason);
    const previous = await tx.assignment.findMany({ where: { organizationId, rosterId: id } });
    const key = ({ date, employeeId, processId }: AssignmentInput) => [date, employeeId, processId].join(":");
    const previousKeys = previous.map((entry) => key({ ...entry, date: entry.date.toISOString().slice(0, 10) })).sort();
    if (JSON.stringify(previousKeys) !== JSON.stringify(expected.map(key).sort())) {
      throw new WorkspaceError(409, "This draft changed since you opened it. Refresh before saving.");
    }
    await tx.assignment.deleteMany({ where: { organizationId, rosterId: id } });
    await tx.assignment.createMany({ data: assignments.map((entry) => ({ ...entry, date: new Date(entry.date), organizationId, rosterId: id })) });
    await tx.rosterEvent.create({ data: {
      organizationId, rosterId: id, subject, action: "EDIT_DRAFT",
      details: { previous: previous.map((entry) => ({ ...entry, date: entry.date.toISOString() })), assignments },
    } });
    return { roster, gaps: report.shifts.filter((shift) => shift.staffed < shift.required) };
  }, { isolationLevel: "Serializable" });
}

export async function restoreDraft(organizationId: string, subject: string, id: string) {
  const { roster } = await rosterDetails(organizationId, id);
  if (roster.status !== "PUBLISHED" && roster.status !== "SUPERSEDED") throw new WorkspaceError(409, "Select a previously published version");
  return saveDraft(organizationId, subject, roster.month, roster.assignments.map(({ date, employeeId, processId }) => ({
    date: date.toISOString().slice(0, 10), employeeId, processId,
  })), "ROLLBACK:" + id);
}

export async function generateDraft(organizationId: string, subject: string, month: string) {
  const shifts = await availability(organizationId, month);
  const slotsByDate = new Map<string, typeof shifts>();
  for (const shift of shifts) {
    const slots = slotsByDate.get(shift.date) ?? [];
    for (let count = 0; count < shift.required; count++) slots.push(shift);
    slotsByDate.set(shift.date, slots);
  }
  const assignments: AssignmentInput[] = [];
  for (const [date, slots] of slotsByDate) {
    const matches = new Map<string, number>();
    function assign(index: number, visited: Set<string>): boolean {
      for (const employeeId of slots[index].eligible) {
        if (visited.has(employeeId)) continue;
        visited.add(employeeId);
        const existing = matches.get(employeeId);
        if (existing === undefined || assign(existing, visited)) {
          matches.set(employeeId, index);
          return true;
        }
      }
      return false;
    }
    slots.forEach((_slot, index) => assign(index, new Set()));
    for (const [employeeId, index] of matches) assignments.push({ date, employeeId, processId: slots[index].processId });
  }
  return saveDraft(organizationId, subject, month, assignments, "MANAGER");
}



