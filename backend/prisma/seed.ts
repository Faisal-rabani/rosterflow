import { db } from "../src/workspace/rosters.ts";


try {
  await db.$transaction(async (tx) => {
    const email = process.env.ROSTERFLOW_DEMO_EMAIL;
    const account = email ? await tx.passwordAccount.findUniqueOrThrow({ where: { email } }) : null;
    const organizationId = account?.organizationId ?? "rosterflow-demo";
    const prefix = account ? organizationId + "-demo-" : "demo-";
    await tx.organization.upsert({
      where: { id: organizationId }, update: {}, create: { id: organizationId, name: "RosterFlow Demo" },
    });
    const podIds = ["support", "returns", "fulfillment"];
    for (const podId of podIds) {
      await tx.pod.upsert({
        where: { id: prefix + podId }, update: {},
        create: { id: prefix + podId, organizationId, name: podId },
      });
    }
    const brands = [["field", "Field & Fern"], ["juniper", "Juniper Goods"]];
    for (const [id, name] of brands) {
      await tx.brand.upsert({ where: { id: prefix + id }, update: {}, create: { id: prefix + id, name, organizationId } });
    }
    const processes = [
      { id: prefix + "field-support", brandId: prefix + "field", name: "Customer Support", operatingDays: [0, 1, 2, 3, 4, 5, 6], minimumStaff: 1 },
      { id: prefix + "juniper-support", brandId: prefix + "juniper", name: "Customer Support", operatingDays: [0, 1, 2, 3, 4, 5, 6], minimumStaff: 2 },
      { id: prefix + "field-returns", brandId: prefix + "field", name: "Returns", operatingDays: [1, 2, 3, 4, 5], minimumStaff: 3 },
      { id: prefix + "juniper-fulfillment", brandId: prefix + "juniper", name: "Fulfillment", operatingDays: [1, 2, 3, 4, 5, 6], minimumStaff: 4 },
    ];
    for (const process of processes) {
      await tx.process.upsert({ where: { id: process.id }, update: {}, create: { ...process, organizationId, closedDates: [] } });
    }
    const sample = Array.from({ length: 30 }, (_, index) => {
      const teamIndex = Math.floor(index / 10);
      const employeeId = prefix + "employee-" + (index + 1);
      return {
        employee: { id: employeeId, organizationId, name: "Demo Employee " + (index + 1), podId: prefix + podIds[teamIndex], weeklyOffs: [index % 7] },
        eligibility: { organizationId, employeeId, processId: processes[teamIndex === 0 ? (index < 2 ? 0 : 1) : teamIndex + 1].id },
      };
    });
    await tx.employee.createMany({ data: sample.map(({ employee }) => employee), skipDuplicates: true });
    await tx.eligibility.createMany({ data: sample.map(({ eligibility }) => eligibility), skipDuplicates: true });
    if (account) {
      const existing = await tx.leave.findFirst({ where: { organizationId, employeeId: prefix + "employee-2", from: new Date("2026-11-01") } });
      if (!existing) await tx.leave.create({ data: {
        organizationId, employeeId: prefix + "employee-2", from: new Date("2026-11-01"),
        through: new Date("2026-11-01"), approved: true,
      } });
    }
  }, { isolationLevel: "Serializable", timeout: 60000 });
} finally {
  await db.$disconnect();
}



