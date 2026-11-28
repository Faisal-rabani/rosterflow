"use client";

import { useState, type FormEvent } from "react";

type Version = { id: string; month: string; version: number; status: string; source: string };
type Assignment = { date: string; processId: string; employeeId: string };
type Workforce = { employees: { id: string; name: string }[]; processes: { id: string; name: string; brand: { name: string } }[] };
type Details = {
  roster: Version & { assignments: Assignment[] };
  gaps: { date: string; processId: string; staffed: number; required: number }[];
  conflicts: { assignment: Assignment; reason: string }[];
};
const assignmentKey = ({ date, processId, employeeId }: Assignment) => [date.slice(0, 10), processId, employeeId].join(":");

async function api<T>(path: string, method = "GET", payload?: unknown): Promise<T> {
  const response = await fetch("/api/workspace/" + path, {
    method, headers: { "Content-Type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  if (response.status === 401) throw new Error("Your session has expired. Sign in again.");
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "The request failed.");
  return data;
}

export function RosterManager() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [versions, setVersions] = useState<Version[]>([]);
  const [workforce, setWorkforce] = useState<Workforce>();
  const [details, setDetails] = useState<Details>();
  const [comparison, setComparison] = useState<Details>();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [baseAssignments, setBaseAssignments] = useState<Assignment[]>([]);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const dirty = JSON.stringify(assignments) !== JSON.stringify(baseAssignments);
  const editable = details?.roster.status === "DRAFT";

  async function run(operation: () => Promise<void>) {
    setPending(true);
    setMessage("");
    try { await operation(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "The request failed."); }
    finally { setPending(false); }
  }

  async function loadMonth() {
    const query = "?month=" + encodeURIComponent(month);
    const [nextVersions, staff] = await Promise.all([api<Version[]>("rosters" + query), api<Workforce>("workforce" + query)]);
    setVersions(nextVersions);
    setWorkforce(staff);
  }

  async function open(id: string) {
    const next = await api<Details>("rosters/" + id);
    setDetails(next);
    setComparison(undefined);
    const normalized = next.roster.assignments.map(({ date, processId, employeeId }) => ({ date: date.slice(0, 10), processId, employeeId }));
    setAssignments(normalized);
    setBaseAssignments(normalized);
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const row = { date: String(data.get("date")), processId: String(data.get("process")), employeeId: String(data.get("employee")) };
    const existing = assignments.findIndex((entry) => entry.date === row.date && entry.employeeId === row.employeeId);
    if (existing >= 0) { setMessage("Remove the existing assignment for this employee and date before adding another."); return; }
    setMessage("");
    setAssignments([...assignments, row]);
  }

  function employeeName(id: string) { return workforce?.employees.find((employee) => employee.id === id)?.name ?? id; }
  function processName(id: string) {
    const process = workforce?.processes.find((entry) => entry.id === id);
    return process ? process.brand.name + " / " + process.name : id;
  }

  return (
    <>
      <fieldset className="workspace-panel planner-form" disabled={pending || dirty}>
        <legend>Find saved rosters</legend>
        <label>Month <input type="month" value={month} onChange={(event) => {
          setMonth(event.target.value); setVersions([]); setWorkforce(undefined); setDetails(undefined); setComparison(undefined);
        }} /></label>
        <button className="button" onClick={() => void run(loadMonth)}>Load versions</button>
        <button className="button" onClick={() => void run(async () => {
          const { roster } = await api<{ roster: Version }>("rosters", "POST", { month });
          await loadMonth(); await open(roster.id);
        })}>Generate draft</button>
      </fieldset>
      <p role="status">{pending ? "Working…" : message}</p>
      {workforce && (
        <section className="workspace-panel">
          <h2>Saved versions</h2>
          {!versions.length && <p>No saved rosters for this month.</p>}
          <ul>{versions.map((version) => <li key={version.id}>
            <button className="version-link" disabled={pending || dirty} onClick={() => void run(() => open(version.id))}>
              Version {version.version} · {version.status} · {version.source === "MCP" ? "Claude / MCP" : version.source.startsWith("ROLLBACK:") ? "Restored version" : "Manager"}
            </button>
          </li>)}</ul>
        </section>
      )}
      {details && (
        <>
          <section className="workspace-panel">
            <h2>Version {details.roster.version} · {details.roster.status}</h2>
            <p>{details.gaps.length} saved coverage gaps · {details.conflicts.length} saved conflicts</p>
            {dirty && <p>Unsaved edits. Save to revalidate coverage.</p>}
            <div className="planner-form">
              {editable && <>
                <button className="button" disabled={!dirty || pending} onClick={() => void run(async () => {
                  await api("rosters/" + details.roster.id + "/assignments", "PUT", { assignments, expected: baseAssignments });
                  await open(details.roster.id);
                })}>Save and validate</button>
                {dirty && <button className="version-link" disabled={pending} onClick={() => setAssignments(baseAssignments)}>Discard edits</button>}
              </>}
              {(editable || details.roster.status === "REVIEW") && <button className="button" disabled={dirty || pending} onClick={() => void run(async () => {
                await api("rosters/" + details.roster.id + "/status", "POST", { status: editable ? "REVIEW" : "PUBLISHED" });
                await loadMonth(); await open(details.roster.id);
              })}>{editable ? "Submit for review" : "Publish roster"}</button>}
              {details.roster.status === "REVIEW" && <button className="version-link" disabled={pending} onClick={() => void run(async () => {
                await api("rosters/" + details.roster.id + "/status", "POST", { status: "DRAFT" });
                await loadMonth(); await open(details.roster.id);
              })}>Reopen for editing</button>}
              {["PUBLISHED", "SUPERSEDED"].includes(details.roster.status) && <button className="button" disabled={pending} onClick={() => void run(async () => {
                const { roster } = await api<{ roster: Version }>("rosters/" + details.roster.id + "/restore", "POST");
                await loadMonth(); await open(roster.id);
              })}>Restore as draft</button>}
            </div>
            <ul>{details.gaps.map((gap) => <li key={gap.date + gap.processId}>{gap.date} · {processName(gap.processId)} · {gap.staffed} of {gap.required} staffed</li>)}</ul>
            <ul>{details.conflicts.map(({ assignment, reason }) => <li key={assignmentKey(assignment)}>{assignment.date} · {employeeName(assignment.employeeId)} · {reason}</li>)}</ul>
          </section>
          <section className="workspace-panel">
            <h2>Assignments</h2>
            {editable && <form className="planner-form" onSubmit={add}>
              <label>Date <input name="date" type="date" min={details.roster.month + "-01"} max={details.roster.month + "-" + new Date(Date.UTC(Number(details.roster.month.slice(0, 4)), Number(details.roster.month.slice(5)), 0)).getUTCDate()} required /></label>
              <label>Process <select name="process" required defaultValue=""><option value="">Choose a process</option>{workforce?.processes.map((entry) => <option key={entry.id} value={entry.id}>{processName(entry.id)}</option>)}</select></label>
              <label>Employee <select name="employee" required defaultValue=""><option value="">Choose an employee</option>{workforce?.employees.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
              <button className="button" disabled={pending}>Add assignment</button>
            </form>}
            <div className="workspace-table" tabIndex={0} role="region" aria-label="Assignments">
              <table><thead><tr><th scope="col">Date</th><th scope="col">Process</th><th scope="col">Employee</th>{editable && <th scope="col">Action</th>}</tr></thead>
                <tbody>{assignments.map((assignment, index) => (
                  <tr key={assignmentKey(assignment)}>
                    <th scope="row">{assignment.date}</th><td>{processName(assignment.processId)}</td>
                    <td>{editable ? <select aria-label={"Employee for " + assignment.date + " " + processName(assignment.processId)} value={assignment.employeeId} disabled={pending} onChange={(event) => {
                      const employeeId = event.target.value;
                      if (assignments.some((entry, position) => position !== index && entry.date === assignment.date && entry.employeeId === employeeId)) {
                        setMessage("This employee already has an assignment on that date."); return;
                      }
                      setMessage("");
                      setAssignments(assignments.map((entry, position) => position === index ? { ...entry, employeeId } : entry));
                    }}>
                      {!workforce?.employees.some((entry) => entry.id === assignment.employeeId) && <option value={assignment.employeeId}>{assignment.employeeId}</option>}
                      {workforce?.employees.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                    </select> : employeeName(assignment.employeeId)}</td>
                    {editable && <td><button className="version-link" disabled={pending} onClick={() => setAssignments(assignments.filter((_, position) => position !== index))}>Remove</button></td>}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </section>
          <section className="workspace-panel">
            <h2>Compare versions</h2>
            <label>Compare with <select value={comparison?.roster.id ?? ""} disabled={pending || dirty} onChange={(event) => {
              const id = event.target.value;
              if (!id) setComparison(undefined);
              else void run(async () => setComparison(await api<Details>("rosters/" + id)));
            }}><option value="">Select a version</option>{versions.filter((entry) => entry.id !== details.roster.id).map((entry) => <option key={entry.id} value={entry.id}>Version {entry.version}</option>)}</select></label>
            {comparison && <Comparison before={comparison.roster.assignments} after={baseAssignments} describe={(entry) => entry.date.slice(0, 10) + " · " + processName(entry.processId) + " · " + employeeName(entry.employeeId)} />}
          </section>
        </>
      )}
    </>
  );
}

function Comparison({ before, after, describe }: { before: Assignment[]; after: Assignment[]; describe: (assignment: Assignment) => string }) {
  const beforeKeys = new Set(before.map(assignmentKey));
  const afterKeys = new Set(after.map(assignmentKey));
  const added = after.filter((entry) => !beforeKeys.has(assignmentKey(entry)));
  const removed = before.filter((entry) => !afterKeys.has(assignmentKey(entry)));
  return <><p>{added.length} added · {removed.length} removed</p><ul>{added.map((entry) => <li key={assignmentKey(entry)}>Added · {describe(entry)}</li>)}{removed.map((entry) => <li key={assignmentKey(entry)}>Removed · {describe(entry)}</li>)}</ul></>;
}
