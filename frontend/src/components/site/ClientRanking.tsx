"use client";

import { useState } from "react";
import { HealthBadge } from "@/components/app/kit";
import { health, totals, formatPercent } from "@/lib/agency/calc";
import { cn } from "@/lib/cn";

/** The hero: the same four clients, ordered by what they pay or by what the agency keeps. Runs on the app's own margin rules. */

const RULES = { target_margin: 50, alert_margin: 30 };
export const SAMPLE_CLIENTS = [
  { name: "Northwind Outdoors", fees: 9500, hours: 142, labor: 7420, costs: 640 },
  { name: "Harbor & Co", fees: 7600, hours: 98, labor: 5120, costs: 380 },
  { name: "Lumen Dental", fees: 4800, hours: 32, labor: 1680, costs: 120 },
  { name: "Fable Books", fees: 3300, hours: 20, labor: 1240, costs: 0 },
].map((c) => {
  const t = totals(c.fees, c.labor, c.costs, c.hours);
  return { ...c, ...t, health: health(t, RULES) };
});

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const MAX = Math.max(...SAMPLE_CLIENTS.map((c) => c.revenue));

export function ClientRanking() {
  const [by, setBy] = useState<"revenue" | "profit">("profit");
  const rows = [...SAMPLE_CLIENTS].sort((a, b) => b[by] - a[by]);
  return (
    <figure className="rounded-2xl border border-line bg-card p-4 shadow-raised sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] font-semibold">
          Clients last month <span className="ml-1 font-normal text-muted">Sample data</span>
        </p>
        <div role="group" aria-label="Order clients by" className="flex rounded-full bg-surface p-1">
          {(
            [
              ["revenue", "What they pay"],
              ["profit", "What you keep"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={by === key}
              onClick={() => setBy(key)}
              className={cn("min-h-11 rounded-full px-3.5 text-[14px] font-semibold", by === key ? "bg-action text-on-action" : "text-muted hover:text-ink")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <ol className="mt-4 divide-y divide-line" aria-live="polite">
        {rows.map((c) => (
          <li key={c.name} className="py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="font-semibold">{c.name}</span>
              <HealthBadge health={c.health} />
            </div>
            <div aria-hidden="true" className="mt-2 flex h-3 gap-0.5" style={{ width: `${(c.revenue / MAX) * 100}%` }}>
              <span className="rounded-l-sm bg-[var(--chart-revenue)]" style={{ width: `${c.margin}%` }} />
              <span className="flex-1 rounded-r-sm bg-[var(--chart-cost)]" />
            </div>
            <p className="mt-2 text-[14px] tabular-nums text-muted">
              Pays {usd(c.revenue)}, costs {usd(c.cost)}, <strong className="font-semibold text-ink">leaves {usd(c.profit)}</strong> ({formatPercent(c.margin)})
            </p>
          </li>
        ))}
      </ol>
      <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-[var(--chart-revenue)]" /> Profit you keep
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-[var(--chart-cost)]" /> Team time and costs
        </span>
      </figcaption>
    </figure>
  );
}
