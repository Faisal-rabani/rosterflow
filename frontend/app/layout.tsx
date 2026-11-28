import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  icons: { icon: "/rosterflow-mark.svg" },
  title: "RosterFlow | Workforce scheduling",
  description: "Plan monthly staffing across brands, processes, and operations pods.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}

