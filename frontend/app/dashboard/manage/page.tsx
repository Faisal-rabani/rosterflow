import { RosterManager } from "./roster-manager";

export default function ManagementPage() {
  return (
    <>
      <header className="manager-heading">
        <p className="label">Scheduling</p>
        <h1>Roster versions</h1>
        <p>Generate monthly drafts, resolve coverage gaps, and publish the reviewed roster.</p>
      </header>
      <RosterManager />
    </>
  );
}
