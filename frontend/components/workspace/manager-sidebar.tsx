"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { workforceSections } from "../../lib/workforce-sections";

const root = "/dashboard/manage";
const sections = [
  { title: "Scheduling", links: [{ href: root, label: "Rosters" }] },
  { title: "Workforce", links: workforceSections.map(({ key, label }) => ({ href: root + "/workforce/" + key, label })) },
  { title: "Integrations", links: [{ href: root + "/claude", label: "Claude integration" }] },
];

function WorkspaceLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="manager-links" aria-label="Control panel sections">
      {sections.map(({ title, links }) => (
        <div key={title} className="manager-link-group">
          <p className="label">{title}</p>
          {links.map(({ href, label }) => (
            <Link key={href} href={href} onClick={onNavigate} aria-current={pathname === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function ManagerSidebar() {
  return (
    <aside className="manager-sidebar">
      <Link className="wordmark manager-brand" href={root}>
        <img src="/rosterflow-mark.svg" alt="" width="34" height="34" /> RosterFlow
      </Link>
      <WorkspaceLinks />
    </aside>
  );
}

export function ManagerTopbar() {
  const mobileMenu = useRef<HTMLDetailsElement>(null);

  return (
    <header className="manager-topbar">
      <div className="manager-topbar-main">
        <details className="manager-mobile-nav" ref={mobileMenu}>
          <summary>Menu</summary>
          <WorkspaceLinks onNavigate={() => { if (mobileMenu.current) mobileMenu.current.open = false; }} />
        </details>
        <span className="manager-topbar-label">Manager workspace</span>
      </div>
      <nav className="manager-account" aria-label="Account">
        <Link href="/">Public site <span aria-hidden="true">↗</span></Link>
        <form action="/api/session/end" method="post"><button type="submit">Sign out</button></form>
      </nav>
    </header>
  );
}
