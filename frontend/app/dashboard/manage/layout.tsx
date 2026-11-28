import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { sessionToken } from "../../../lib/workspace-session";
import { ManagerSidebar } from "../../../components/workspace/manager-sidebar";

export const dynamic = "force-dynamic";

export default async function ManagerLayout({ children }: { children: ReactNode }) {
  if (!(await sessionToken())) redirect("/login");

  return (
    <div className="manager-shell">
      <a className="skip-link" href="#manager-main">Skip to content</a>
      <ManagerSidebar />
      <main id="manager-main" className="manager-content">{children}</main>
    </div>
  );
}
