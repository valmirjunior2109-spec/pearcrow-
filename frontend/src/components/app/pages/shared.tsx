"use client";

import Link from "next/link";
import { AlertTriangle, CircleAlert, Info } from "lucide-react";
import type { Alert, Totals } from "@/lib/agency/calc";
import { formatPercent } from "@/lib/agency/calc";
import { cn } from "@/lib/cn";
import { useAgency } from "../AgencyProvider";
import { Stat } from "../kit";

const SEVERITY = {
  critical: { Icon: AlertTriangle, className: "text-critical", label: "Critical" },
  warning: { Icon: CircleAlert, className: "text-warning", label: "Warning" },
  info: { Icon: Info, className: "text-muted", label: "Note" },
} as const;

export function AlertList({ alerts }: { alerts: Alert[] }) {
  return (
    <ul className="divide-y divide-line">
      {alerts.map((alert) => {
        const { Icon, className, label } = SEVERITY[alert.severity];
        return (
          <li key={alert.id} className="flex gap-3 px-4 py-3.5 sm:px-5">
            <Icon aria-hidden="true" className={cn("mt-0.5 h-5 w-5 shrink-0", className)} />
            <div className="min-w-0">
              <p className="font-semibold">
                <span className="sr-only">{label}: </span>
                <Link href={alert.href} className="text-ink underline-offset-2">
                  {alert.title}
                </Link>
              </p>
              <p className="text-[15px] text-muted">{alert.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Revenue, costs, profit, margin and what an hour of work brings in. */
export function TotalsRow({ totals }: { totals: Totals }) {
  const { money, money2, agency } = useAgency();
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <Stat label="Revenue" value={money(totals.revenue)} />
      <Stat label="Costs" value={money(totals.cost)} note={`${money(totals.labor)} labor, ${money(totals.direct)} other`} />
      <Stat label="Profit" value={money(totals.profit)} tone={totals.profit < 0 ? "bad" : undefined} />
      <Stat label="Margin" value={formatPercent(totals.margin)} note={`Target ${agency.target_margin}%`} tone={totals.margin !== null && totals.margin < agency.alert_margin ? "bad" : undefined} />
      <Stat label="Revenue per hour" value={totals.hours ? money2(totals.revenue / totals.hours) : "–"} note={totals.hours ? `${totals.hours.toLocaleString("en-US")} h worked, ${money2(totals.labor / totals.hours)} average cost` : "No hours logged"} />
    </div>
  );
}
