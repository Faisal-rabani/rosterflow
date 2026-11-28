import Link from "next/link";
import { redirect } from "next/navigation";
import { sessionToken } from "../../../lib/workspace-session";
import { RosterManager } from "./roster-manager";

export const dynamic = "force-dynamic";

export default async function ManagementPage() {

  if (!(await sessionToken())) redirect("/login");
  return (
    <main className="operations">
      <header className="workspace-nav"><div className="wrap">
        <Link className="wordmark" href="/dashboard">RosterFlow</Link>
        <Link href="/dashboard/manage/workforce">Workforce</Link>
        <Link href="/dashboard/claude">Claude integration</Link>
        <form action="/api/session/end" method="post"><button className="button">Sign out</button></form>
      </div></header>
      <div className="wrap workspace-content">
        <p className="label">Organization workspace</p><h1>Roster versions</h1>
        <RosterManager />
      </div>
    </main>
  );
}



