"use client";

import { useEffect, useRef, useState } from "react";

const links = [
  ["#workflow", "Workflow"],
  ["#coverage", "Roster demo"],
  ["#contact", "Contact"],
];

export function MobileNavigation({ loginHref }: { loginHref: string }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 751px)");
    const onResize = () => {
      if (desktop.matches) drawer.current?.close();
    };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  function showMenu() {
    drawer.current?.showModal();
    setOpen(true);
  }

  function closeMenu() {
    drawer.current?.close();
  }

  return (
    <>
      <button className="mobile-menu-trigger" type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls="mobile-navigation" onClick={showMenu}>
        Menu <span className="menu-lines" aria-hidden="true" />
      </button>
      <dialog className="mobile-drawer" id="mobile-navigation" aria-label="Site menu" ref={drawer} onClose={() => setOpen(false)}>
        <div className="drawer-header">
          <a className="wordmark" href="#top" onClick={closeMenu}><img className="brand-mark" src="/rosterflow-mark.svg" alt="" width="30" height="30" /> RosterFlow</a>
          <button className="drawer-close" type="button" aria-label="Close menu" onClick={closeMenu}>×</button>
        </div>
        <nav className="drawer-links" aria-label="Mobile navigation">
          {[...links, [loginHref, "Open workspace"]].map(([href, label]) => (
            <a key={href} href={href} onClick={closeMenu}>{label}<span aria-hidden="true">↗</span></a>
          ))}
        </nav>
      </dialog>
    </>
  );
}
