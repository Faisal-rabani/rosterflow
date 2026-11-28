"use client";

import { useEffect, useState, type FormEvent } from "react";

type RecordData = { id: string; name?: string; [key: string]: unknown };
type Settings = { pods: RecordData[]; brands: (RecordData & { processes: RecordData[] })[]; employees: RecordData[]; leave: RecordData[] };
type Group = "pods" | "brands" | "processes" | "employees" | "leave";
const groups: { key: Group; label: string }[] = [
  { key: "pods", label: "Pods" }, { key: "brands", label: "Brands" }, { key: "processes", label: "Processes" },
  { key: "employees", label: "Employees" }, { key: "leave", label: "Leave" },
];
const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function WorkforceManager() {
  const [settings, setSettings] = useState<Settings>();
  const [group, setGroup] = useState<Group>("pods");
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [formRevision, setFormRevision] = useState(0);

  async function refresh(signal?: AbortSignal) {
    const response = await fetch("/api/workspace/settings", { signal });
    if (!response.ok) throw new Error(response.status === 401 ? "Sign in again to continue." : "Could not load workforce settings.");
    setSettings(await response.json());
  }

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal).catch((error) => {
      if (!controller.signal.aborted) setMessage(error.message);
    });
    return () => controller.abort();
  }, []);

  const processes = settings?.brands.flatMap((brand) => brand.processes) ?? [];
  const rows = group === "processes" ? processes : settings?.[group] ?? [];
  const record = rows.find(({ id }) => id === selected);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (field: string) => String(form.get(field) ?? "");
    let data: object;
    switch (group) {
      case "processes": data = { name: text("name"), brandId: text("brandId"),
        minimumStaff: Number(text("minimumStaff")), operatingDays: form.getAll("days").map(Number),
        closedDates: text("closedDates").split(/\s+/).filter(Boolean) }; break;
      case "employees": data = { name: text("name"), podId: text("podId"), active: form.has("active"),
        weeklyOffs: form.getAll("days").map(Number), processIds: form.getAll("processIds") }; break;
      case "leave": data = { employeeId: text("employeeId"), from: text("from"), through: text("through"), approved: form.has("approved") }; break;
      default: data = { name: text("name") };
    }
    setPending(true);
    setMessage("");
    try {
      const method = !selected ? "POST" : group === "pods" || group === "brands" ? "PATCH" : "PUT";
      const response = await fetch("/api/workspace/" + group + (selected ? "/" + selected : ""), {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.issues?.map((issue: { path: string[]; message: string }) => issue.path.join(".") + " " + issue.message).join(". ") || error.error || "Could not save.");
      }
      const saved: RecordData = await response.json();
      await refresh();
      setSelected(saved.id);
      setFormRevision((revision) => revision + 1);
      setMessage("Saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save.");
    } finally { setPending(false); }
  }

  const value = (key: string) => String(record?.[key] ?? "");
  const selectedDays = (record?.[group === "employees" ? "weeklyOffs" : "operatingDays"] ?? []) as number[];
  const eligible = (record?.eligibility ?? []) as { processId: string }[];

  function options(records: RecordData[], field: string, label: string) {
    return <label>{label} <select name={field} defaultValue={value(field)} required>
      <option value="">Select {label.toLowerCase()}</option>
      {records.map((entry) => <option key={entry.id} value={entry.id}>{entry.name ?? entry.id}</option>)}
    </select></label>;
  }

  return (
    <section className="workspace-panel">
      <p role="status">{message}</p>
      {settings && <>
        <div className="planner-form">
          <div className="workforce-sections" role="group" aria-label="Record type">
            {groups.map(({ key, label }) => (
              <button key={key} type="button" aria-pressed={group === key} disabled={pending}
                onClick={() => { setGroup(key); setSelected(""); setMessage(""); }}>
                {label}
              </button>
            ))}
          </div>
          <label>Record <select value={selected} disabled={pending} onChange={(event) => { setSelected(event.target.value); setMessage(""); }}>
            <option value="">Create new</option>
            {rows.map((entry) => <option key={entry.id} value={entry.id}>{entry.name ?? (settings.employees.find(({ id }) => id === entry.employeeId)?.name ?? "Employee") + " · " + String(entry.from).slice(0, 10)}</option>)}
          </select></label>
        </div>
        <form key={group + ":" + selected + ":" + formRevision} onSubmit={save}>
          <fieldset className="workspace-edit-fields" disabled={pending}>
            <legend>{record ? "Edit record" : "New record"}</legend>
            {group !== "leave" && <label>Name <input name="name" defaultValue={value("name")} required maxLength={120} /></label>}
            {group === "processes" && <>
              {options(settings.brands, "brandId", "Brand")}
              <label>Minimum staff <input name="minimumStaff" type="number" min="0" max="100" defaultValue={record ? value("minimumStaff") : "1"} required /></label>
            </>}
            {group === "employees" && <>
              {options(settings.pods, "podId", "Pod")}
              <label><input name="active" type="checkbox" defaultChecked={record?.active !== false} /> Active</label>
              <fieldset><legend>Eligible processes</legend>
                {settings.brands.flatMap((brand) => brand.processes.map((process) => <label key={process.id}>
                  <input type="checkbox" name="processIds" value={process.id} defaultChecked={eligible.some(({ processId }) => processId === process.id)} /> {brand.name} / {process.name}
                </label>))}
              </fieldset>
            </>}
            {(group === "processes" || group === "employees") && <fieldset><legend>{group === "employees" ? "Weekly days off" : "Operating days"}</legend>
              {weekdays.map((day, index) => <label key={day}><input type="checkbox" name="days" value={index} defaultChecked={selectedDays.includes(index)} /> {day}</label>)}
            </fieldset>}
            {group === "processes" && <label>Closed dates (YYYY-MM-DD, one per line) <textarea name="closedDates" rows={3}
              defaultValue={((record?.closedDates ?? []) as string[]).map((date) => date.slice(0, 10)).join("\n")} /></label>}
            {group === "leave" && <>
              {options(settings.employees, "employeeId", "Employee")}
              <label>From <input name="from" type="date" defaultValue={value("from").slice(0, 10)} required /></label>
              <label>Through <input name="through" type="date" defaultValue={value("through").slice(0, 10)} required /></label>
              <label><input name="approved" type="checkbox" defaultChecked={record?.approved === true} /> Approved</label>
            </>}
            <button className="button">{pending ? "Saving…" : "Save record"}</button>
          </fieldset>
        </form>
      </>}
    </section>
  );
}
