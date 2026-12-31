"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { HEALTH_LABELS, formatHours, formatPercent } from "@/lib/agency/calc";
import { downloadCsv } from "@/lib/csv";
import { useAgency, usePeriod, useReport } from "../AgencyProvider";
import { ClientForm } from "../forms";
import { Card, CheckField, Empty, ErrorNote, HealthBadge, Loading, PageHeader, PeriodSelect, Table, Td } from "../kit";

export function Clients() {
  const { clients, money } = useAgency();
  const { period, setPeriod, range } = usePeriod();
  const { report, error } = useReport(range);
  const [adding, setAdding] = useState(false);
  const [archived, setArchived] = useState(false);
  const rows = report?.clients.filter((r) => archived || !r.client.archived) ?? [];
  const hasArchived = clients.some((c) => c.archived);

  function exportCsv() {
    downloadCsv(
      `client-margins-${range.from}-to-${range.to}.csv`,
      rows.map((r) => ({ client: r.client.name, revenue: r.revenue, labor_cost: r.labor, other_costs: r.direct, profit: r.profit, margin_percent: r.margin === null ? "" : r.margin.toFixed(2), hours: r.hours, status: HEALTH_LABELS[r.health] })),
    );
  }

  return (
    <>
      <PageHeader title="Clients" description="Ranked by profit, not by revenue.">
        <PeriodSelect value={period} onChange={setPeriod} />
        <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>
          Export CSV
        </Button>
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" className="h-4 w-4" /> Add client
        </Button>
      </PageHeader>
      <ErrorNote>{error}</ErrorNote>
      <Card flush>
        {!report ? (
          !error && <Loading />
        ) : rows.length ? (
          <Table label="Clients" head={["Client", { label: "Revenue", right: true }, { label: "Costs", right: true }, { label: "Profit", right: true }, { label: "Margin", right: true }, { label: "Hours", right: true }, { label: "Short of target", right: true }, "Status"]}>
            {rows.map((row) => (
              <tr key={row.client.id}>
                <Td className="min-w-[160px] font-medium">
                  <Link href={`/app/clients/${row.client.id}`} className="text-ink">
                    {row.client.name}
                  </Link>
                  {row.client.archived && <span className="ml-2 text-[13px] font-normal text-muted">Archived</span>}
                </Td>
                <Td right>{money(row.revenue)}</Td>
                <Td right>{money(row.cost)}</Td>
                <Td right className={row.profit < 0 ? "text-critical" : undefined}>
                  {money(row.profit)}
                </Td>
                <Td right>{formatPercent(row.margin)}</Td>
                <Td right>{formatHours(row.hours)}</Td>
                <Td right>{row.gap ? money(row.gap) : "–"}</Td>
                <Td>
                  <HealthBadge health={row.health} />
                </Td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty title={hasArchived ? "No active clients" : "No clients yet"} action={<Button onClick={() => setAdding(true)}>Add client</Button>}>
            Add a client, then its retainers and projects.
          </Empty>
        )}
      </Card>
      {hasArchived && <CheckField label="Show archived clients" checked={archived} onChange={(event) => setArchived(event.target.checked)} />}
      {adding && <ClientForm onClose={() => setAdding(false)} />}
    </>
  );
}
