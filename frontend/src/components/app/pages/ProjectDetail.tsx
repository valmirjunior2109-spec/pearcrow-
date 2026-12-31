"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { bestCase, formatHours, formatPercent, round2, termsOn } from "@/lib/agency/calc";
import { formatDay, monthStart } from "@/lib/agency/dates";
import { fetchAll, friendlyError } from "@/lib/agency/data";
import { BILLING_LABELS, type Project, type RetainerTerms, type RevenueEntry, type TimeEntry } from "@/lib/agency/types";
import { useAgency, usePeriod, useReport } from "../AgencyProvider";
import { CostForm, EndProjectForm, ProjectForm, RevenueForm, TermsForm } from "../forms";
import { Card, ConfirmDialog, Empty, ErrorNote, HealthBadge, Loading, Meter, PageHeader, PeriodSelect, RowButton, Table, Td, useSave } from "../kit";
import { CostTable, useCosts } from "./CostTable";
import { TotalsRow } from "./shared";

export function ProjectDetail({ id }: { id: string }) {
  const { projects } = useAgency();
  const project = projects.find((p) => p.id === id);
  if (!project)
    return (
      <Empty title="Project not found" action={<Link href="/app/projects">Back to projects</Link>}>
        It may have been deleted.
      </Empty>
    );
  return <Detail project={project} />;
}

function Detail({ project }: { project: Project }) {
  const { db, terms, members, today, version, money, money2, clientName, refresh } = useAgency();
  const router = useRouter();
  const { id, billing_type: type } = project;
  const { period, setPeriod, range } = usePeriod();
  const { report, error } = useReport(range);
  // the whole life of the project, for fixed fees and hour budgets
  const life = useReport({ from: project.start_date < today ? project.start_date : today, to: today }).report?.byProject.get(id);
  const month = useReport({ from: monthStart(today), to: today }).report?.byProject.get(id);
  const { costs, error: costsError } = useCosts({ projectId: id });
  const [time, setTime] = useState<TimeEntry[] | null>(null);
  const [extras, setExtras] = useState<RevenueEntry[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"edit" | "terms" | "end" | "delete" | "cost" | "extra" | null>(null);
  const [extra, setExtra] = useState<RevenueEntry | null>(null);
  const [removing, setRemoving] = useState<{ table: "revenue_entries" | "retainer_terms"; id: string; title: string; body: string } | null>(null);
  const { busy, error: saveError, run } = useSave();
  const close = () => setDialog(null);

  useEffect(() => {
    let live = true;
    Promise.all([
      fetchAll<TimeEntry>((a, b) => db.from("time_entries").select("*").eq("project_id", id).gte("worked_on", range.from).lte("worked_on", range.to).order("worked_on", { ascending: false }).order("id").range(a, b)),
      fetchAll<RevenueEntry>((a, b) => db.from("revenue_entries").select("*").eq("project_id", id).order("received_on", { ascending: false }).order("id").range(a, b)),
    ])
      .then(([nextTime, nextExtras]) => {
        if (!live) return;
        setTime(nextTime);
        setExtras(nextExtras);
      })
      .catch((reason: Error) => live && setLoadError(friendlyError(reason)));
    return () => {
      live = false;
    };
  }, [db, id, range.from, range.to, version]);

  const row = report?.byProject.get(id);
  const own: RetainerTerms[] = terms.filter((t) => t.project_id === id).sort((a, b) => b.effective_from.localeCompare(a.effective_from));
  const now = termsOn(terms, id, today);
  const best = type === "fixed" && life ? bestCase(project, life, today) : null;
  const people = members
    .map((member) => {
      const entries = time?.filter((t) => t.member_id === member.id) ?? [];
      return { member, hours: round2(entries.reduce((s, t) => s + t.hours, 0)), cost: round2(entries.reduce((s, t) => s + t.hours * t.cost_rate, 0)) };
    })
    .filter((p) => p.hours > 0)
    .sort((a, b) => b.cost - a.cost);

  const facts: [string, string][] = [
    ["Billing", BILLING_LABELS[type]],
    ...(type === "fixed" ? ([["Fee", money2(project.fixed_fee ?? 0)]] as [string, string][]) : []),
    ...(type === "hourly" ? ([["Bill rate", `${money2(project.hourly_rate ?? 0)} per hour`]] as [string, string][]) : []),
    ...(type === "retainer" && now ? ([["Monthly fee", money2(now.monthly_fee)]] as [string, string][]) : []),
    ["Dates", `${formatDay(project.start_date)} to ${project.end_date ? formatDay(project.end_date) : "open"}`],
    ...(project.renewal_date ? ([["Renews", formatDay(project.renewal_date)]] as [string, string][]) : []),
  ];

  return (
    <>
      <p className="-mb-3 text-[15px]">
        <Link href={`/app/clients/${project.client_id}`}>{clientName(project.client_id)}</Link>
      </p>
      <PageHeader
        title={project.name}
        description={
          <span className="flex flex-wrap items-center gap-3">
            {row && <HealthBadge health={row.health} />}
            {project.status === "completed" && <span>{type === "retainer" ? "Ended" : "Completed"}</span>}
          </span>
        }
      >
        <PeriodSelect value={period} onChange={setPeriod} />
        <Button variant="secondary" onClick={() => setDialog("edit")}>
          Edit
        </Button>
        {project.status === "active" ? (
          <Button variant="secondary" onClick={() => setDialog("end")}>
            {type === "retainer" ? "End retainer" : "Mark completed"}
          </Button>
        ) : (
          <Button variant="secondary" disabled={busy} onClick={() => void run(() => db.from("projects").update({ status: "active", ...(type === "retainer" ? { end_date: null } : {}) }).eq("id", id)).then(refresh)}>
            Reopen
          </Button>
        )}
      </PageHeader>
      <ErrorNote>{error ?? costsError ?? loadError ?? saveError}</ErrorNote>
      {row ? <TotalsRow totals={row} /> : !error && <Loading />}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Contract" action={type === "retainer" ? <Button variant="ghost" onClick={() => setDialog("terms")}>Change fee</Button> : undefined}>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-[15px]">
            {facts.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {type === "retainer" && now?.included_hours && month && (
            <div className="mt-5">
              <p className="mb-2 text-[15px]">
                <strong className="font-semibold">{formatHours(month.hours)}</strong> of {formatHours(now.included_hours)} included hours used this month
              </p>
              <Meter used={month.hours} total={now.included_hours} label="Included hours used this month" />
            </div>
          )}
          {type !== "retainer" && project.budget_hours && life && (
            <div className="mt-5">
              <p className="mb-2 text-[15px]">
                <strong className="font-semibold">{formatHours(life.hours)}</strong> of {formatHours(project.budget_hours)} budgeted hours used since it started
              </p>
              <Meter used={life.hours} total={project.budget_hours} label="Budgeted hours used" />
            </div>
          )}
          {best && life && (
            <p className="mt-5 border-t border-line pt-4 text-[15px]">
              Since it started, {money(life.cost)} spent against {money(best.revenue)} of total revenue.{" "}
              {project.status === "active" ? (
                <>
                  With no more costs it would end at <strong className="font-semibold">{formatPercent(best.margin)}</strong>, so that&apos;s the best margin still possible.
                </>
              ) : (
                <>
                  Final margin: <strong className="font-semibold">{formatPercent(best.margin)}</strong>.
                </>
              )}
            </p>
          )}
          {own.length > 1 && (
            <div className="mt-5 border-t border-line pt-4">
              <h3 className="text-[15px] font-semibold">Fee history</h3>
              <ul className="mt-1 text-[15px]">
                {own.map((t, index) => (
                  <li key={t.id} className="flex min-h-10 items-center justify-between gap-3">
                    <span>
                      {money2(t.monthly_fee)}
                      {t.included_hours ? `, ${formatHours(t.included_hours)} h` : ""} <span className="text-muted">from {formatDay(t.effective_from)}</span>
                    </span>
                    {index < own.length - 1 && (
                      <RowButton label={`Delete the fee from ${formatDay(t.effective_from)}`} onClick={() => setRemoving({ table: "retainer_terms", id: t.id, title: "Delete this fee change?", body: "The previous fee applies again from that date, and the margins since then are recalculated." })}>
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </RowButton>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card title="Who the hours go to" flush action={<Link href={`/app/time?project=${id}`} className="text-[14px] font-medium">Log hours</Link>}>
          {!time ? (
            <Loading />
          ) : people.length ? (
            <Table label="Labor by person in this period" head={["Person", { label: "Hours", right: true }, { label: "Cost", right: true }, { label: "Share of labor", right: true }]}>
              {people.map((p) => (
                <tr key={p.member.id}>
                  <Td className="font-medium">{p.member.name}</Td>
                  <Td right>{formatHours(p.hours)}</Td>
                  <Td right>{money(p.cost)}</Td>
                  <Td right>{row?.labor ? `${Math.round((p.cost / row.labor) * 100)}%` : "–"}</Td>
                </tr>
              ))}
            </Table>
          ) : (
            <p className="px-4 pb-5 text-[15px] text-muted sm:px-5">No hours logged in this period.</p>
          )}
        </Card>
      </div>

      <Card title="Costs" flush action={<Button variant="ghost" onClick={() => setDialog("cost")}>Add cost</Button>}>
        {!costs ? <Loading /> : costs.length ? <CostTable costs={costs} /> : <p className="px-4 pb-5 text-[15px] text-muted sm:px-5">Freelancers, tools or ad spend you pay for this project.</p>}
      </Card>

      <Card title="Extra revenue" flush action={<Button variant="ghost" onClick={() => setDialog("extra")}>Add extra revenue</Button>}>
        {!extras ? (
          <Loading />
        ) : extras.length ? (
          <Table label="Extra revenue" head={["Description", "Date", { label: "Amount", right: true }, ""]}>
            {extras.map((e) => (
              <tr key={e.id}>
                <Td className="font-medium">{e.description}</Td>
                <Td className="whitespace-nowrap text-muted">{formatDay(e.received_on)}</Td>
                <Td right>{money2(e.amount)}</Td>
                <Td className="whitespace-nowrap py-1 text-right">
                  <RowButton label={`Edit ${e.description}`} onClick={() => setExtra(e)}>
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </RowButton>
                  <RowButton label={`Delete ${e.description}`} onClick={() => setRemoving({ table: "revenue_entries", id: e.id, title: "Delete this revenue?", body: "It stops counting in every margin." })}>
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </RowButton>
                </Td>
              </tr>
            ))}
          </Table>
        ) : (
          <p className="px-4 pb-5 text-[15px] text-muted sm:px-5">Change orders and anything billed on top of the {type === "hourly" ? "hours" : "fee"}, which is already counted.</p>
        )}
      </Card>

      <div>
        <Button variant="ghost" className="!text-critical" onClick={() => setDialog("delete")}>
          Delete {type === "retainer" ? "retainer" : "project"}
        </Button>
      </div>

      {dialog === "edit" && <ProjectForm project={project} onClose={close} />}
      {dialog === "terms" && <TermsForm project={project} terms={now} onClose={close} />}
      {dialog === "end" && <EndProjectForm project={project} onClose={close} />}
      {dialog === "cost" && <CostForm projectId={id} onClose={close} />}
      {(dialog === "extra" || extra) && (
        <RevenueForm
          projectId={id}
          entry={extra ?? undefined}
          onClose={() => {
            close();
            setExtra(null);
          }}
        />
      )}
      {removing && (
        <ConfirmDialog title={removing.title} action={() => db.from(removing.table).delete().eq("id", removing.id)} onDone={refresh} onClose={() => setRemoving(null)}>
          {removing.body}
        </ConfirmDialog>
      )}
      {dialog === "delete" && (
        <ConfirmDialog
          title={`Delete ${project.name}?`}
          action={() => db.from("projects").delete().eq("id", id)}
          onDone={async () => {
            router.replace("/app/projects");
            await refresh();
          }}
          onClose={close}
        >
          Its hours, revenue and costs are deleted too, and your past totals change. It can&apos;t be undone. To keep the history, {type === "retainer" ? "end the retainer" : "mark it as completed"} instead.
        </ConfirmDialog>
      )}
    </>
  );
}
