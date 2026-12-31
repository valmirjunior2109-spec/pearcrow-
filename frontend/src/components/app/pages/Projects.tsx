"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatHours, formatPercent, HEALTH_LABELS } from "@/lib/agency/calc";
import { BILLING_LABELS, type BillingType } from "@/lib/agency/types";
import { downloadCsv } from "@/lib/csv";
import { useAgency, usePeriod, useReport } from "../AgencyProvider";
import { ProjectForm } from "../forms";
import { Card, Empty, ErrorNote, FIELD, HealthBadge, Loading, PageHeader, PeriodSelect, Table, Td } from "../kit";

export function Projects() {
  const { clients, projects, money, clientName } = useAgency();
  const { period, setPeriod, range } = usePeriod();
  const { report, error } = useReport(range);
  const [adding, setAdding] = useState(false);
  const [type, setType] = useState<BillingType | "all">("all");
  const [status, setStatus] = useState<"active" | "completed">("active");
  const rows = [...(report?.byProject.values() ?? [])].filter((r) => r.project.status === status && (type === "all" || r.project.billing_type === type)).sort((a, b) => a.profit - b.profit || a.project.name.localeCompare(b.project.name));

  return (
    <>
      <PageHeader title="Projects" description="Least profitable first.">
        <PeriodSelect value={period} onChange={setPeriod} />
        <Button
          variant="secondary"
          disabled={!rows.length}
          onClick={() =>
            downloadCsv(
              `project-margins-${range.from}-to-${range.to}.csv`,
              rows.map((r) => ({ client: clientName(r.project.client_id), project: r.project.name, billing: BILLING_LABELS[r.project.billing_type], revenue: r.revenue, labor_cost: r.labor, other_costs: r.direct, profit: r.profit, margin_percent: r.margin === null ? "" : r.margin.toFixed(2), hours: r.hours, status: HEALTH_LABELS[r.health] })),
            )
          }
        >
          Export CSV
        </Button>
        <Button onClick={() => setAdding(true)} disabled={!clients.length}>
          <Plus aria-hidden="true" className="h-4 w-4" /> Add project
        </Button>
      </PageHeader>
      <ErrorNote>{error}</ErrorNote>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Billing type" value={type} onChange={(event) => setType(event.target.value as BillingType | "all")} className={`${FIELD} !w-auto`}>
          <option value="all">All billing types</option>
          {Object.entries(BILLING_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value as "active" | "completed")} className={`${FIELD} !w-auto`}>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      <Card flush>
        {!report ? (
          !error && <Loading />
        ) : rows.length ? (
          <Table label="Projects" head={["Project", "Billing", { label: "Revenue", right: true }, { label: "Labor", right: true }, { label: "Other costs", right: true }, { label: "Profit", right: true }, { label: "Margin", right: true }, { label: "Hours", right: true }, "Status"]}>
            {rows.map((row) => (
              <tr key={row.project.id}>
                <Td className="min-w-[150px] font-medium">
                  <Link href={`/app/projects/${row.project.id}`} className="text-ink">
                    {row.project.name}
                  </Link>
                  <span className="block text-[14px] font-normal text-muted">{clientName(row.project.client_id)}</span>
                </Td>
                <Td className="whitespace-nowrap text-muted">{BILLING_LABELS[row.project.billing_type]}</Td>
                <Td right>{money(row.revenue)}</Td>
                <Td right>{money(row.labor)}</Td>
                <Td right>{money(row.direct)}</Td>
                <Td right className={row.profit < 0 ? "text-critical" : undefined}>
                  {money(row.profit)}
                </Td>
                <Td right>{formatPercent(row.margin)}</Td>
                <Td right>{formatHours(row.hours)}</Td>
                <Td>
                  <HealthBadge health={row.health} />
                </Td>
              </tr>
            ))}
          </Table>
        ) : projects.length ? (
          <Empty title="No projects match these filters" />
        ) : clients.length ? (
          <Empty title="No projects yet" action={<Button onClick={() => setAdding(true)}>Add project</Button>}>
            Add a retainer, a fixed-fee project or hourly work.
          </Empty>
        ) : (
          <Empty title="Add a client first" action={<Link href="/app/clients">Go to clients</Link>}>
            Every project belongs to a client.
          </Empty>
        )}
      </Card>
      {adding && <ProjectForm onClose={() => setAdding(false)} />}
    </>
  );
}
