"use client";

import { useState } from "react";
import { formatMonth } from "@/lib/agency/dates";
import { formatPercent, round2 } from "@/lib/agency/calc";
import type { MonthTotals } from "@/lib/agency/types";
import { cn } from "@/lib/cn";
import { Table, Td } from "./kit";

/** A clean axis: the smallest 1, 2, 2.5 or 5 × 10ⁿ step that covers the maximum in at most 4 steps. */
export function axisStep(max: number): number {
  if (max <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(max / 4));
  return [1, 2, 2.5, 5, 10].map((n) => n * power).find((step) => step * 4 >= max)!;
}

/** Revenue against everything it cost (delivery + overhead), month by month: columns, with the figures as a table too. */
export function MonthsChart({ months, currency, money }: { months: MonthTotals[]; currency: string; money: (n: number) => string }) {
  const [asTable, setAsTable] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const rows = months.map((m) => {
    const cost = round2(m.delivery_cost + m.overhead);
    const net = round2(m.revenue - cost);
    return { ...m, cost, net, margin: m.revenue > 0 ? (net / m.revenue) * 100 : null };
  });
  const top = Math.max(0, ...rows.flatMap((r) => [r.revenue, r.cost]));
  const step = axisStep(top);
  const ticks = Math.max(1, Math.ceil(top / step));
  const max = step * ticks;
  const compact = new Intl.NumberFormat("en-US", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 });
  const shown = active === null ? null : rows[active];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ul className="flex gap-5 text-[13px] text-muted" aria-label="Legend">
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-[var(--chart-revenue)]" /> Revenue
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-[var(--chart-cost)]" /> Costs, overhead included
          </li>
        </ul>
        <button type="button" onClick={() => setAsTable(!asTable)} className="min-h-10 text-[14px] font-medium text-accent underline underline-offset-2">
          {asTable ? "Show chart" : "Show as table"}
        </button>
      </div>
      {asTable ? (
        <div className="-mx-4 mt-2 sm:-mx-5">
          <Table label="Revenue, costs and net profit by month" head={["Month", { label: "Revenue", right: true }, { label: "Delivery costs", right: true }, { label: "Overhead", right: true }, { label: "Net profit", right: true }, { label: "Net margin", right: true }]}>
            {[...rows].reverse().map((r) => (
              <tr key={r.month}>
                <Td className="whitespace-nowrap">{formatMonth(r.month, "long")}</Td>
                <Td right>{money(r.revenue)}</Td>
                <Td right>{money(r.delivery_cost)}</Td>
                <Td right>{money(r.overhead)}</Td>
                <Td right>{money(r.net)}</Td>
                <Td right>{formatPercent(r.margin)}</Td>
              </tr>
            ))}
          </Table>
        </div>
      ) : (
        <div className="relative mt-4 pl-14" onMouseLeave={() => setActive(null)}>
          <div className="relative h-52">
            {Array.from({ length: ticks + 1 }, (_, i) => (
              <div key={i} aria-hidden="true" className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(i / ticks) * 100}%` }}>
                <span className="absolute -left-14 -top-2 w-12 text-right text-[12px] leading-4 text-muted">{compact.format(i * step)}</span>
              </div>
            ))}
            <div className="absolute inset-0 flex">
              {rows.map((r, i) => (
                <button
                  key={r.month}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  aria-label={`${formatMonth(r.month, "long")}: revenue ${money(r.revenue)}, costs ${money(r.cost)}, net profit ${money(r.net)}`}
                  className={cn("flex h-full min-w-0 flex-1 cursor-default items-end justify-center gap-0.5 px-0.5", active === i && "bg-surface")}
                >
                  <span className="w-full max-w-[18px] rounded-t bg-[var(--chart-revenue)]" style={{ height: `${(r.revenue / max) * 100}%` }} />
                  <span className="w-full max-w-[18px] rounded-t bg-[var(--chart-cost)]" style={{ height: `${(r.cost / max) * 100}%` }} />
                </button>
              ))}
            </div>
          </div>
          <div aria-hidden="true" className="mt-2 flex text-[12px] text-muted">
            {rows.map((r, i) => (
              <span key={r.month} className={cn("flex-1 text-center", rows.length > 6 && i % 2 === 0 && "max-sm:invisible")}>
                {formatMonth(r.month)}
              </span>
            ))}
          </div>
          {shown && active !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 z-10 w-48 rounded-md border border-line bg-card p-3 text-[13px] shadow-raised"
              style={active < rows.length / 2 ? { left: `calc(3.5rem + (100% - 3.5rem) * ${(active + 1) / rows.length} + 4px)` } : { right: `calc((100% - 3.5rem) * ${(rows.length - active) / rows.length} + 4px)` }}
            >
              <p className="font-semibold">{formatMonth(shown.month, "long")}</p>
              {[
                ["Revenue", money(shown.revenue)],
                ["Costs", money(shown.cost)],
                ["Net profit", money(shown.net)],
                ["Net margin", formatPercent(shown.margin)],
              ].map(([k, v]) => (
                <p key={k} className="mt-1 flex justify-between gap-3">
                  <span className="text-muted">{k}</span>
                  <span className="font-semibold tabular-nums">{v}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
