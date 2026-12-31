"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatHours, formatPercent, runningOn, termsOn } from "@/lib/agency/calc";
import { addDays, daysBetween, formatDay, monthStart } from "@/lib/agency/dates";
import { useAgency, useReport } from "../AgencyProvider";
import { ProjectForm, TermsForm } from "../forms";
import type { Project } from "@/lib/agency/types";
import { Card, Empty, ErrorNote, HealthBadge, Loading, Meter, PageHeader, Stat, Table, Td } from "../kit";

export function Retainers() {
  const { agency, clients, projects, terms, today, money, money2, clientName } = useAgency();
  const recentRange = useMemo(() => ({ from: addDays(today, -29), to: today }), [today]);
  const monthRange = useMemo(() => ({ from: monthStart(today), to: today }), [today]);
  const { report: recent, error } = useReport(recentRange);
  const { report: month } = useReport(monthRange);
  const [adding, setAdding] = useState(false);
  const [changing, setChanging] = useState<Project | null>(null);

  const retainers = projects.filter((p) => p.billing_type === "retainer" && p.status === "active" && (!p.end_date || p.end_date >= today));
  const running = retainers.filter((p) => runningOn(p, today));
  const mrr = running.reduce((sum, p) => sum + (termsOn(terms, p.id, today)?.monthly_fee ?? 0), 0);
  const over = running.filter((p) => {
    const included = termsOn(terms, p.id, today)?.included_hours;
    return included && (month?.byProject.get(p.id)?.hours ?? 0) > included;
  }).length;
  const atRisk = running.reduce((sum, p) => {
    const margin = recent?.byProject.get(p.id);
    return margin && margin.cost > 0 && (margin.margin ?? 0) < agency.target_margin ? sum + (termsOn(terms, p.id, today)?.monthly_fee ?? 0) : sum;
  }, 0);
  const renewing = running.filter((p) => p.renewal_date && p.renewal_date >= today && p.renewal_date <= addDays(today, 60)).length;

  return (
    <>
      <PageHeader title="Retainers" description="What each recurring contract really earns, and which ones to reprice before they renew.">
        <Button onClick={() => setAdding(true)} disabled={!clients.length}>
          <Plus aria-hidden="true" className="h-4 w-4" /> Add retainer
        </Button>
      </PageHeader>
      <ErrorNote>{error}</ErrorNote>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Monthly recurring revenue" value={money(mrr)} note={`${running.length} running`} />
        <Stat label="Recurring revenue below target" value={money(atRisk)} note={`Margin under ${agency.target_margin}%, last 30 days`} tone={atRisk ? "bad" : undefined} />
        <Stat label="Over their hours this month" value={over} tone={over ? "bad" : undefined} />
        <Stat label="Renewing in 60 days" value={renewing} />
      </div>
      <Card flush>
        {!recent || !month ? (
          !error && <Loading />
        ) : retainers.length ? (
          <Table label="Retainers" head={["Retainer", { label: "Monthly fee", right: true }, "Hours this month", { label: "Earned per hour", right: true }, { label: "Margin", right: true }, "Status", "Renewal"]}>
            {retainers.map((p) => {
              const now = termsOn(terms, p.id, today);
              const row = recent.byProject.get(p.id)!;
              const used = month.byProject.get(p.id)!.hours;
              return (
                <tr key={p.id}>
                  <Td className="min-w-[170px]">
                    <Link href={`/app/projects/${p.id}`} className="font-medium text-ink">
                      {p.name}
                    </Link>
                    <span className="block text-[14px] text-muted">{clientName(p.client_id)}</span>
                  </Td>
                  <Td right>
                    <span className="block">{money(now?.monthly_fee ?? 0)}</span>
                    <button type="button" aria-label={`Change the fee of ${p.name}`} onClick={() => setChanging(p)} className="min-h-8 text-[14px] font-medium text-accent underline underline-offset-2">
                      Change
                    </button>
                  </Td>
                  <Td className="min-w-[150px]">
                    <span className="mb-1.5 block whitespace-nowrap text-[14px] tabular-nums">
                      {formatHours(used)}
                      {now?.included_hours ? ` of ${formatHours(now.included_hours)}` : " (no limit set)"}
                    </span>
                    {now?.included_hours && <Meter used={used} total={now.included_hours} label={`${p.name}: included hours used`} />}
                  </Td>
                  <Td right>{row.hours ? money2(row.revenue / row.hours) : "–"}</Td>
                  <Td right>{formatPercent(row.margin)}</Td>
                  <Td>{p.start_date > today ? <span className="whitespace-nowrap text-muted">Starts {formatDay(p.start_date)}</span> : <HealthBadge health={row.health} />}</Td>
                  <Td className="whitespace-nowrap text-muted">
                    {p.renewal_date ? formatDay(p.renewal_date) : p.end_date ? `Ends ${formatDay(p.end_date)}` : "Not set"}
                    {p.renewal_date && <span className="block text-[13px]">{p.renewal_date < today ? "Date has passed" : `in ${daysBetween(today, p.renewal_date)} days`}</span>}
                  </Td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty title="No running retainers" action={clients.length ? <Button onClick={() => setAdding(true)}>Add retainer</Button> : <Link href="/app/clients">Add a client first</Link>}>
            Add a monthly contract to see the hours it uses and the margin it leaves.
          </Empty>
        )}
      </Card>
      {adding && <ProjectForm type="retainer" onClose={() => setAdding(false)} />}
      {changing && <TermsForm project={changing} terms={termsOn(terms, changing.id, today)} onClose={() => setChanging(null)} />}
    </>
  );
}
