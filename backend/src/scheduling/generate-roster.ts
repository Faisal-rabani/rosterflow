const teams = ["Support", "Returns", "Fulfillment"] as const;
const firstNames = ["Aditi", "Arjun", "Diya", "Kabir", "Meera", "Nikhil", "Priya", "Rohan", "Sana", "Vivaan"];
const lastNames = ["Shah", "Mehta", "Rao"];
const weekdays = [1, 2, 3, 4, 5];

const employees = teams.flatMap((pod, podIndex) =>
  firstNames.map((name, index) => ({
    id: podIndex * firstNames.length + index + 1,
    name: name + " " + lastNames[podIndex],
    pod,
    weeklyOff: (index + podIndex) % 7,
  })),
);

const processes = [
  { brand: "Field & Fern", name: "Customer support", headcount: 1, days: [0, ...weekdays, 6], eligible: [1, 2] },
  { brand: "Juniper Goods", name: "Customer support", headcount: 2, days: [0, ...weekdays, 6], eligible: [3, 4, 5, 6, 7, 8, 9, 10] },
  { brand: "Field & Fern", name: "Returns", headcount: 3, days: weekdays, eligible: employees.filter((employee) => employee.pod === "Returns").map((employee) => employee.id) },
  { brand: "Juniper Goods", name: "Fulfillment", headcount: 4, days: [...weekdays, 6], eligible: employees.filter((employee) => employee.pod === "Fulfillment").map((employee) => employee.id) },
];

export function generateRoster(month: string, includeLeave: boolean) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1, 1));
  const leaveDay = 1 + (7 - date.getUTCDay()) % 7;
  const leaveDate = month + "-" + String(leaveDay).padStart(2, "0");
  const rows = [];

  while (date.getUTCMonth() === monthNumber - 1) {
    const day = date.toISOString().slice(0, 10);
    const weekday = date.getUTCDay();
    const assignedToday = new Set<number>();

    for (const process of processes) {
      if (!process.days.includes(weekday)) continue;
      const unavailable = employees.filter((employee) => process.eligible.includes(employee.id) &&
        (employee.weeklyOff === weekday || (includeLeave && employee.id === 2 && day === leaveDate)));
      const staff = employees.filter((employee) => process.eligible.includes(employee.id) &&
        !unavailable.includes(employee) && !assignedToday.has(employee.id)).slice(0, process.headcount);
      staff.forEach((employee) => assignedToday.add(employee.id));
      rows.push({
        date: day, brand: process.brand, process: process.name, required: process.headcount,
        staff: staff.map((employee) => employee.name),
        unavailable: unavailable.map((employee) => employee.name),
      });
    }
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return { month, employees, rows, leaveDate };
}
