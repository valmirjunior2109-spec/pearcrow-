import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app/AppShell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** The signed-in app. Access is decided by the database (RLS): without a session there is nothing to load. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
