"use client";

import { useState, type FormEvent } from "react";

type Shift = { date: string; brand: string; process: string; required: number; staff: string[]; unavailable: string[] };
type Roster = { month: string; leaveDate: string; employees: { id: number; name: string; pod: string }[]; rows: Shift[] };

export function WorkspaceRoster() {
  const [roster, setRoster] = useState<Roster>();
  const [gapsOnly, setGapsOnly] = useState(false);
  const [pod, setPod] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams({ month: String(form.get("month")), includeLeave: String(form.has("includeLeave")) });
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/rosters?" + params);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setRoster(result);
      setGapsOnly(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not generate the roster.");
    } finally {
      setPending(false);
    }
  }

  const gaps = roster?.rows.filter((shift) => shift.staff.length < shift.required) ?? [];

  return (
    <>
      <form className="workspace-panel planner-form" onSubmit={generate}>
        <label>Roster month <input type="month" name="month" defaultValue="2026-11" min="2000-01" max="2099-12" required /></label>
        <label className="leave-control"><input type="checkbox" name="includeLeave" defaultChecked /> Include sample Sunday leave</label>
        <button className="button" disabled={pending}>{pending ? "Generating…" : "Generate roster"}</button>
      </form>
      {error && <p className="conflict" role="alert">{error}</p>}
      {roster && (
        <>
          <p role="status">{roster.month} · {roster.rows.length} shifts · {gaps.length} coverage gaps</p>
          <section className="workspace-panel" aria-labelledby="assignments-title">
            <div className="workspace-panel-header">
              <h2 id="assignments-title">Shift assignments</h2>
              <label className="leave-control"><input type="checkbox" checked={gapsOnly} onChange={(event) => setGapsOnly(event.target.checked)} /> Show coverage gaps only</label>
            </div>
            {gapsOnly && gaps.length === 0 ? <p>All operating shifts meet minimum coverage.</p> : (
              <div className="workspace-table" tabIndex={0} role="region" aria-label="Shift assignments table">
                <table>
                  <thead><tr><th scope="col">Date</th><th scope="col">Brand</th><th scope="col">Process</th><th scope="col">Staffed</th><th scope="col">Assigned employees</th></tr></thead>
                  <tbody>
                    {(gapsOnly ? gaps : roster.rows).map((shift) => (
                      <tr key={shift.date + shift.brand + shift.process}>
                        <th scope="row">{shift.date}</th><td>{shift.brand}</td><td>{shift.process}</td>
                        <td className={shift.staff.length < shift.required ? "shortage" : ""}>{shift.staff.length} / {shift.required}</td>
                        <td>{shift.staff.length ? shift.staff.join(", ") : "Uncovered"}{shift.staff.length < shift.required && shift.unavailable.length > 0 && <small>Unavailable: {shift.unavailable.join(", ")}</small>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section className="workspace-panel" aria-labelledby="workforce-title">
            <div className="workspace-panel-header">
              <h2 id="workforce-title">Workforce · {roster.employees.length} employees</h2>
              <label>Filter by pod <select value={pod} onChange={(event) => setPod(event.target.value)}>
                <option value="">All pods</option>
                {[...new Set(roster.employees.map((employee) => employee.pod))].map((team) => <option key={team}>{team}</option>)}
              </select></label>
            </div>
            <ul className="workspace-employees">
              {roster.employees.filter((employee) => !pod || employee.pod === pod).map((employee) => <li key={employee.id}>{employee.name}<small>{employee.pod}</small></li>)}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
