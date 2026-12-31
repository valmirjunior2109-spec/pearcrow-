"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { formatPercent, type ClientRow } from "@/lib/agency/calc";
import { fetchMonths, friendlyError } from "@/lib/agency/data";
import { loadSampleData } from "@/lib/agency/sample";
import type { MonthTotals } from "@/lib/agency/types";
import { cn } from "@/lib/cn";
import { useAgency, usePeriod, useReport } from "../AgencyProvider";
import { Card, Empty, ErrorNote, HealthBadge, Loading, PageHeader, PeriodSelect, Stat, Table, Td, useSave } from "../kit";
import { MonthsChart } from "../MonthsChart";
import { AlertList } from "./shared";

function Setup() {
  const { db, agency, clients, projects, members, today, refresh, version } = useAgency();
  const [logged, setLogged] = useState<boolean | null>(null);
  const { busy, error, run } = useSave();
  useEffect(() => {
    let live = true;
    void db
      .from("time_entries")
      .select("id")
      .limit(1)
      .then(({ data }) => live && setLogged(Boolean(data?.length)));
    return () => {
      live = false;
    };
  }, [db, version]);
  const steps = [
    { done: members.length > 0, title: "Add your team and what an hour costs", href: "/app/team" },
    { done: clients.length > 0, title: "Add your clients", href: "/app/clients" },
    { done: projects.length > 0, title: "Add retainers and projects with their fees", href: "/app/projects" },
    { done: Boolean(logged), title: "Log the hours worked", href: "/app/time" },
  ];
  if (logged === null || steps.every((s) => s.done)) return null;
  const empty = !members.length && !clients.length;
  return (
    <Card title="Get to your first margin">
      <p className="text-[15px] text-muted">Four steps. A client&apos;s margin shows up as soon as it has a fee and some hours.</p>
      <ol className="mt-3">
        {steps.map((step) => (
          <li key={step.href}>
            <Link href={step.href} className={cn("flex min-h-11 items-center gap-3 text-[16px]", step.done ? "text-muted no-underline" : "font-medium text-ink")}>
              {step.done ? <Check aria-hidden="true" className="h-5 w-5 text-success" /> : <Circle aria-hidden="true" className="h-5 w-5 text-muted" />}
              {step.title}
              {step.done && <span className="sr-only">(done)</span>}
            </Link>
          </li>
        ))}
      </ol>
      {empty && (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <Button variant="secondary" disabled={busy} onClick={() => void run(() => loadSampleData(db, agency.id, today)).then(refresh)}>
            {busy ? "Loading…" : "Load sample data"}
          </Button>
          <span className="text-[14px] text-muted">See the app working first. You can delete it all in Settings.</span>
        </div>
      )}
      <ErrorNote>{error}</ErrorNote>
    </Card>
  );
}

/** Profit per client on a shared scale: right of the line it makes money, left of it it loses. */
function ProfitBar({ row, scale }: { row: ClientRow; scale: { min: number; max: number } }) {
  const span = scale.max - scale.min || 1;
  const zero = (-scale.min / span) * 100;
  const width = (Math.abs(row.profit) / span) * 100;
  return (
    <div aria-hidden="true" className="relative h-3 w-full min-w-[120px]">
      <span className="absolute inset-y-[-4px] w-px bg-line-strong" style={{ left: `${zero}%` }} />
      <span className={cn("absolute inset-y-0", row.profit < 0 ? "rounded-l bg-critical" : "rounded-r bg-[var(--chart-revenue)]")} style={{ width: `${width}%`, left: `${row.profit < 0 ? zero - width : zero}%` }} />
    </div>
  );
}

export function Dashboard() {
  const { db, agency, alerts, today, version, money } = useAgency();
  const { period, setPeriod, range } = usePeriod();
  const { report, error } = useReport(range);
  const [months, setMonths] = useState<MonthTotals[] | null>(null);
  const [monthsError, setMonthsError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    fetchMonths(db, agency.id, today)
      .then((rows) => live && setMonths(rows))
      .catch((reason: Error) => live && setMonthsError(friendlyError(reason)));
    return () => {
      live = false;
    };
  }, [db, agency.id, today, version]);

  const rows = report?.clients.filter((c) => c.health !== "idle") ?? [];
  const scale = { min: Math.min(0, ...rows.map((r) => r.profit)), max: Math.max(0, ...rows.map((r) => r.profit)) };
  const activity = months?.some((m) => m.revenue || m.delivery_cost || m.overhead);

  return (
    <>
      <PageHeader title="Dashboard" description="Where your agency makes money, and where it leaks.">
        <PeriodSelect value={period} onChange={setPeriod} />
      </PageHeader>
      <Setup />
      <ErrorNote>{error ?? monthsError}</ErrorNote>
      {report ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="Revenue" value={money(report.gross.revenue)} />
          <Stat label="Client margin" value={formatPercent(report.gross.margin)} note={`${money(report.gross.profit)} before overhead`} tone={report.gross.margin !== null && report.gross.margin < agency.alert_margin ? "bad" : undefined} />
          <Stat label="Overhead" value={money(report.overhead)} />
          <Stat label="Net profit" value={money(report.net)} note={`${formatPercent(report.netMargin)} of revenue`} tone={report.net < 0 ? "bad" : undefined} />
          <Stat label="Profit you're missing" value={money(report.gap)} note={`To bring every client to ${agency.target_margin}%`} />
        </div>
      ) : (
        !error && <Loading />
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card title="Which clients make you money" flush action={<Link href="/app/clients" className="text-[14px] font-medium">All clients</Link>}>
          {!report ? (
            <Loading />
          ) : rows.length ? (
            <Table label="Clients by profit" head={["Client", { label: "Revenue", right: true, className: "max-sm:hidden" }, { label: "Profit", right: true }, { label: "Profit as a bar", hidden: true, className: "max-md:hidden xl:max-2xl:hidden" }, { label: "Margin", right: true }, { label: "Status", className: "max-sm:hidden" }]}>
              {rows.map((row) => (
                <tr key={row.client.id}>
                  <Td className="font-medium sm:min-w-[150px]">
                    <Link href={`/app/clients/${row.client.id}`} className="text-ink">
                      {row.client.name}
                    </Link>
                    <span className="mt-1.5 block sm:hidden">
                      <HealthBadge health={row.health} />
                    </span>
                  </Td>
                  <Td right className="max-sm:hidden">{money(row.revenue)}</Td>
                  <Td right className={row.profit < 0 ? "text-critical" : undefined}>
                    {money(row.profit)}
                  </Td>
                  <Td className="w-[24%] max-md:hidden xl:max-2xl:hidden">
                    <ProfitBar row={row} scale={scale} />
                  </Td>
                  <Td right>{formatPercent(row.margin)}</Td>
                  <Td className="max-sm:hidden">
                    <HealthBadge health={row.health} />
                  </Td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty title="No client activity in this period" action={<Link href="/app/clients" className={buttonClasses("secondary")}>Go to clients</Link>}>
              Clients show up here once they have revenue, hours or costs.
            </Empty>
          )}
        </Card>
        <Card title="Needs attention" flush action={alerts && alerts.length > 5 ? <Link href="/app/alerts" className="text-[14px] font-medium">All {alerts.length}</Link> : undefined}>
          {!alerts ? <Loading /> : alerts.length ? <AlertList alerts={alerts.slice(0, 5)} /> : <Empty title="Nothing to flag">Margins, hours and renewals are all within your limits.</Empty>}
        </Card>
      </div>

      {months && activity && (
        <Card title="Last 12 months">
          <MonthsChart months={months} currency={agency.currency} money={money} />
          <p className="mt-3 text-[13px] text-muted">The current month counts only the days so far.</p>
        </Card>
      )}
    </>
  );
}
