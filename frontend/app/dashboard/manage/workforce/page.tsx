import { WorkforceManager } from "./workforce-manager";

export default function WorkforcePage() {
  return (
    <>
      <header className="manager-heading">
        <p className="label">Operations</p>
        <h1>Workforce settings</h1>
        <p>Manage the people, brands, and staffing rules used by your rosters.</p>
      </header>
      <WorkforceManager />
    </>
  );
}
