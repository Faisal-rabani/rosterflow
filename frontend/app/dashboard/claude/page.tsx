import Link from "next/link";

export const dynamic = "force-dynamic";

const tools = [
  ["get_workforce", "Read employees, eligibility, approved availability dates, and process staffing requirements."],
  ["get_availability", "Read operating shifts and the eligible employees available for each one."],
  ["list_rosters", "List saved roster versions for a month."],
  ["get_roster", "Inspect a roster's assignments, coverage gaps, and conflicts."],
  ["save_roster_draft", "Validate a staffing proposal and save it as a draft for manager review."],
];

export default function ClaudeIntegrationPage() {

  return (
    <main className="operations">
      <div className="wrap workspace-content">
        <Link href="/dashboard">← Manager workspace</Link>
        <p className="label">Integrations</p>
        <h1>Claude</h1>
        <p>Use Claude to analyze coverage and save a staffing proposal for your team to review.</p>
        <section className="workspace-panel">
          <h2>Connect RosterFlow</h2>
          <p>The Claude connector is disabled. The manager workspace uses email and password, and MCP needs separate client authorization before it can be enabled.</p>
        </section>
        <section className="workspace-panel">
          <h2>Available tools</h2>
          <dl>{tools.map(([name, description]) => <div key={name}><dt><code>{name}</code></dt><dd>{description}</dd></div>)}</dl>
        </section>
        <section className="workspace-panel">
          <h2>Example prompts</h2>
          <ul>
            <li>List our roster versions for November 2026 and explain the staffing gaps in the latest draft.</li>
            <li>Propose an alternative using only eligible, available employees. Show unresolved shifts, then save the validated proposal as a new draft.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}


