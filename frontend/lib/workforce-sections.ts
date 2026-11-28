export const workforceSections = [
  { key: "employees", label: "Employees", description: "Manage employee profiles, process eligibility, and weekly days off." },
  { key: "leave", label: "Leave", description: "Record planned absences and approve leave used in roster availability checks." },
  { key: "pods", label: "Pods", description: "Organize employees into operations teams." },
  { key: "brands", label: "Brands", description: "Manage the brands your operations teams support." },
  { key: "processes", label: "Processes", description: "Set operating days, closure dates, and minimum staffing by process." },
] as const;

export type WorkforceSection = (typeof workforceSections)[number]["key"];
