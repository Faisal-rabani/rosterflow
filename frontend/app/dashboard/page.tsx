import Link from "next/link";
import { WorkspaceRoster } from "./workspace-roster";

export default function Dashboard() {
  return (
    <main className="operations">
      <header className="workspace-nav">
        <div className="wrap">
          <Link className="wordmark" href="/"><img src="/rosterflow-mark.svg" width="38" height="38" alt="" /> RosterFlow</Link>
          <div><Link href="/dashboard/manage">Organization workspace</Link> · <Link href="/dashboard/claude">Claude integration</Link></div>
        </div>
      </header>
      <div className="wrap workspace-content">
        <p className="label">Manager workspace · Sample workforce</p>
        <h1>Monthly roster</h1>
        <p>Generate assignments and review coverage by brand, process, and date.</p>
        <WorkspaceRoster />
      </div>
    </main>
  );
}


