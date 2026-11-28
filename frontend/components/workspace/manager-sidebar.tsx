"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";

const sections = [
  { href: "/dashboard/manage", label: "Rosters", icon: "▦" },
  { href: "/dashboard/manage/workforce", label: "Workforce", icon: "◉" },
  { href: "/dashboard/manage/claude", label: "Claude integration", icon: "↗" },
];

function WorkspaceLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="manager-links" aria-label="Workspace sections">
      {sections.map(({ href, label, icon }) => (
        <Link key={href} href={href} onClick={onNavigate} aria-current={pathname === href ? "page" : undefined}>
          <span className="manager-nav-icon" aria-hidden="true">{icon}</span>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function ManagerSidebar() {
  const mobileMenu = useRef<HTMLDetailsElement>(null);

  return (
    <aside className="manager-sidebar">
      <Link className="wordmark manager-brand" href="/dashboard/manage">
        <img src="/rosterflow-mark.svg" alt="" width="34" height="34" /> RosterFlow
      </Link>
      <div className="manager-desktop-nav">
        <p className="label">Workspace</p>
        <WorkspaceLinks />
      </div>
      <details className="manager-mobile-nav" ref={mobileMenu}>
        <summary>Menu</summary>
        <WorkspaceLinks onNavigate={() => { if (mobileMenu.current) mobileMenu.current.open = false; }} />
      </details>
      <div className="manager-account">
        <Link href="/">Public site <span aria-hidden="true">↗</span></Link>
        <form action="/api/session/end" method="post"><button type="submit">Sign out</button></form>
      </div>
    </aside>
  );
}
