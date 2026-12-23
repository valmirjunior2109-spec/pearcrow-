"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { FunnelExtras, FunnelRow } from "@/app/api/admin/funnel/route";

/**
 * O funil da validação, por canal: visitantes → testes → relatórios com problema → viram a oferta → pagaram o relatório.
 * A meta do teste de 21 dias: ~200 relatórios com problema; 4 pagamentos ou mais valida o relatório pago.
 */

const PERIODS = [7, 21, 30, 90] as const;
const GOAL = { withProblems: 200, paid: 4 };
const pct = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(part / whole < 0.1 ? 1 : 0)}%` : "–");

export function FunnelPanel({ token }: { token: string }) {
  const [days, setDays] = useState<number>(21);
  const [data, setData] = useState<({ rows: FunnelRow[]; total: FunnelRow } & FunnelExtras) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/funnel?days=${days}`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
    const body = (await response.json().catch(() => ({}))) as { rows?: FunnelRow[]; total?: FunnelRow; error?: { message?: string } } & Partial<FunnelExtras>;
    if (response.status === 403) return setHidden(true);
    if (!response.ok || !body.rows || !body.total) return setError(body.error?.message ?? "Could not load the funnel.");
    setError(null);
    setData({ rows: body.rows, total: body.total, failures: body.failures ?? {}, returning: body.returning ?? 0 });
  }, [token, days]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  if (hidden) return null;
  const t = data?.total;
  const steps = t
    ? [
        { label: "Visitors", value: t.visitors, rate: "" },
        { label: "Checks", value: t.checks, rate: pct(t.checks, t.visitors) },
        { label: "With problems", value: t.withProblems, rate: pct(t.withProblems, t.checks) },
        { label: "Saw the offer", value: t.offerViews, rate: "" },
        { label: "Opened checkout", value: t.checkoutStarts, rate: pct(t.checkoutStarts, t.offerViews) },
        { label: "Paid", value: t.paid, rate: pct(t.paid, t.checkoutStarts) },
      ]
    : [];

  return (
    <section aria-labelledby="funnel-heading" className="rounded-xl border border-line p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="funnel-heading" className="text-xl font-semibold">
          Validation funnel
        </h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Period">
          {PERIODS.map((d) => (
            <Button key={d} variant={d === days ? "primary" : "ghost"} onClick={() => setDays(d)} aria-pressed={d === days}>
              {d} days
            </Button>
          ))}
          <Button variant="ghost" onClick={() => void load()}>
            Refresh
          </Button>
        </div>
      </div>
      <p className="mt-1 text-muted">
        Goal: {GOAL.withProblems} reports with problems; {GOAL.paid}+ paid validates the full report. Rates under each number are from the step before.
      </p>
      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-critical bg-critical-soft p-4 font-semibold text-critical">
          {error}
        </p>
      )}
      {t && data && (
        <>
          <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-6 sm:gap-3">
            {steps.map((s) => (
              <div key={s.label} className="rounded-lg border border-line p-3">
                <dt className="text-sm text-muted">{s.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">{s.value}</dd>
                {s.rate && <dd className="text-sm text-muted tabular-nums">{s.rate}</dd>}
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm">
            Progress: <strong className="tabular-nums">{t.withProblems}</strong> of {GOAL.withProblems} reports with problems · <strong className="tabular-nums">{t.paid}</strong> of {GOAL.paid} payments
          </p>
          <p className="mt-1 text-sm text-muted">
            Opened checkout without paying: <strong className="tabular-nums text-ink">{Math.max(0, t.checkoutStarts - t.paid)}</strong> · Returning visitors (2+ days):{" "}
            <strong className="tabular-nums text-ink">{data.returning}</strong> · Checks that didn&apos;t start:{" "}
            {Object.keys(data.failures).length ? (
              Object.entries(data.failures)
                .sort((a, b) => b[1] - a[1])
                .map(([code, n]) => `${code} ${n}`)
                .join(", ")
            ) : (
              <span>none</span>
            )}
          </p>
          <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Funnel by channel">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="py-2 pr-3 font-semibold">Channel</th>
                  <th className="py-2 pr-3 text-right font-semibold">Visitors</th>
                  <th className="py-2 pr-3 text-right font-semibold">Checks</th>
                  <th className="py-2 pr-3 text-right font-semibold">With problems</th>
                  <th className="py-2 pr-3 text-right font-semibold">Saw offer</th>
                  <th className="py-2 pr-3 text-right font-semibold">Checkout</th>
                  <th className="py-2 text-right font-semibold">Paid</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length ? (
                  data.rows.map((r) => (
                    <tr key={r.channel} className="border-b border-line">
                      <td className="break-all py-2 pr-3 font-mono">{r.channel}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{r.visitors}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {r.checks} <span className="text-muted">{pct(r.checks, r.visitors)}</span>
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{r.withProblems}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{r.offerViews}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{r.checkoutStarts}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">{r.paid}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-3 text-muted">
                      No visits in this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
