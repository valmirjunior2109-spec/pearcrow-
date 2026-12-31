"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Briefcase, Clock, LayoutDashboard, LogOut, Menu, Receipt, Repeat, Settings, UserRound, Users, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { planSummary } from "@/lib/billing";
import { cn } from "@/lib/cn";
import { AgencyProvider, useAgency } from "./AgencyProvider";

const NAV = [
  { href: "/app", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/app/alerts", label: "Alerts", Icon: Bell },
  { href: "/app/clients", label: "Clients", Icon: Users },
  { href: "/app/projects", label: "Projects", Icon: Briefcase },
  { href: "/app/retainers", label: "Retainers", Icon: Repeat },
  { href: "/app/time", label: "Time", Icon: Clock },
  { href: "/app/costs", label: "Costs", Icon: Receipt },
  { href: "/app/team", label: "Team", Icon: UserRound },
  { href: "/app/settings", label: "Settings", Icon: Settings },
];

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { agency, alerts, db, subscription } = useAgency();
  const [open, setOpen] = useState(false);
  const urgent = alerts?.filter((a) => a.severity !== "info").length ?? 0;

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[232px_minmax(0,1fr)]">
      <header className="flex items-center justify-between border-b border-line bg-card px-3 py-1.5 lg:hidden">
        <Logo href="/app" label="Dashboard" />
        <button type="button" aria-expanded={open} aria-controls="app-nav" onClick={() => setOpen(!open)} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface">
          {open ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
          <span className="sr-only">Menu</span>
        </button>
      </header>
      <aside id="app-nav" className={cn("border-b border-line bg-card px-3 py-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r", !open && "max-lg:hidden")}>
        <div className="hidden px-2 lg:block">
          <Logo href="/app" label="Dashboard" />
        </div>
        <p className="truncate px-3 pb-2 text-sm text-muted lg:pt-3" title={agency.name}>
          {agency.name}
        </p>
        <nav aria-label="App">
          <ul className="space-y-0.5">
            {NAV.map(({ href, label, Icon }) => {
              const current = href === "/app" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] font-medium no-underline", current ? "bg-accent-soft text-ink" : "text-muted hover:bg-surface hover:text-ink")}
                  >
                    <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                    {label}
                    {href === "/app/alerts" && urgent > 0 && (
                      <span className="ml-auto rounded-full bg-critical px-2 text-[13px] font-semibold leading-5 text-bg">
                        {urgent}
                        <span className="sr-only"> need attention</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="mt-4 flex items-center justify-between lg:mt-auto">
          <button type="button" onClick={() => void db.auth.signOut({ scope: "local" })} className="inline-flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] font-medium text-muted hover:text-ink">
            <LogOut aria-hidden="true" className="h-[18px] w-[18px]" />
            Sign out
          </button>
          <ThemeToggle />
        </div>
      </aside>
      <main id="main" tabIndex={-1} className="min-w-0 focus:outline-none">
        <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8">
          {(subscription.status !== "active" || subscription.cancel_at) && (
            <p className={cn("rounded-lg px-4 py-2.5 text-[15px]", subscription.status === "past_due" ? "bg-critical-soft text-critical" : "bg-accent-soft")}>
              {planSummary(subscription)} <Link href="/app/settings">Manage billing</Link>
            </p>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AgencyProvider>
      <Shell>{children}</Shell>
    </AgencyProvider>
  );
}

