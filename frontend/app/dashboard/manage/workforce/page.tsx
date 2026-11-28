import Link from "next/link";
import { redirect } from "next/navigation";
import { sessionToken } from "../../../../lib/workspace-session";
import { WorkforceManager } from "./workforce-manager";

export const dynamic = "force-dynamic";

export default async function WorkforcePage() {
  if (!(await sessionToken())) redirect("/login");
  return (
    <main className="wrap workspace-content">
      <Link href="/dashboard/manage">← Roster versions</Link>
      <h1>Workforce settings</h1>
      <p>Manage the people and rules used to generate and validate your rosters.</p>
      <WorkforceManager />
    </main>
  );
}


