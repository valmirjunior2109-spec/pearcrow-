"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { feesToTarget, formatHours, formatPercent } from "@/lib/agency/calc";
import { BILLING_LABELS } from "@/lib/agency/types";
import { useAgency, usePeriod, useReport } from "../AgencyProvider";
import { ClientForm, CostForm, ProjectForm } from "../forms";
import { Card, ConfirmDialog, Empty, ErrorNote, HealthBadge, Loading, PageHeader, PeriodSelect, Table, Td, useSave } from "../kit";
import { CostTable, useCosts } from "./CostTable";
import { TotalsRow } from "./shared";

export function ClientDetail({ id }: { id: string }) {
  const { db, clients, agency, money, refresh } = useAgency();
  const router = useRouter();
  const client = clients.find((c) => c.id === id);
  const { period, setPeriod, range } = usePeriod();
  const { report, error } = useReport(range);
  const { costs, error: costsError } = useCosts({ clientId: id });
  const [dialog, setDialog] = useState<"edit" | "project" | "cost" | "delete" | null>(null);
  const { busy, error: archiveError, run } = useSave();
  const close = () => setDialog(null);
  const row = report?.clients.find((r) => r.client.id === id);

  if (!client)
    return (
      <Empty title="Client not found" action={<Link href="/app/clients">Back to clients</Link>}>
        It may have been deleted.
      </Empty>
    );
  return (
    <>
      <p className="-mb-3 text-[15px]">
        <Link href="/app/clients">Clients</Link>
      </p>
      <PageHeader
        title={client.name}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {row && <HealthBadge health={row.health} />}
            {client.archived && <span>Archived</span>}
            {client.contact_name && <span>{client.contact_name}</span>}
            {client.contact_email && <a href={`mailto:${client.contact_email}`}>{client.contact_email}</a>}
          </span>
        }
      >
        <PeriodSelect value={period} onChange={setPeriod} />
        <Button variant="secondary" onClick={() => setDialog("edit")}>
          Edit
        </Button>
        <Button onClick={() => setDialog("project")} disabled={client.archived}>
          <Plus aria-hidden="true" className="h-4 w-4" /> Add project
        </Button>
      </PageHeader>
      <ErrorNote>{error ?? costsError ?? archiveError}</ErrorNote>
      {row ? <TotalsRow totals={row} /> : !error && <Loading />}
      {row && row.gap > 0 && row.health !== "idle" && (
        <p className="rounded-lg border border-line bg-warning-soft px-4 py-3 text-[15px] sm:px-5">
          <strong className="font-semibold">
            {money(row.gap)} short of your {agency.target_margin}% target
          </strong>{" "}
          in this period. To close it, cut costs by that much
          {row.labor > 0 ? ` (about ${formatHours(Math.ceil(row.gap / (row.labor / row.hours)))} hours of work)` : ""} or bring in {money(feesToTarget(row, agency))} more for the same work.
        </p>
      )}

      <Card title="Projects and retainers" flush>
        {row?.projects.length ? (
          <Table label={`Projects of ${client.name}`} head={["Project", "Billing", { label: "Revenue", right: true }, { label: "Costs", right: true }, { label: "Profit", right: true }, { label: "Margin", right: true }, { label: "Hours", right: true }, "Status"]}>
            {row.projects.map((p) => (
              <tr key={p.project.id}>
                <Td className="min-w-[150px] font-medium">
                  <Link href={`/app/projects/${p.project.id}`} className="text-ink">
                    {p.project.name}
                  </Link>
                </Td>
                <Td className="text-muted">{BILLING_LABELS[p.project.billing_type]}</Td>
                <Td right>{money(p.revenue)}</Td>
                <Td right>{money(p.cost)}</Td>
                <Td right className={p.profit < 0 ? "text-critical" : undefined}>
                  {money(p.profit)}
                </Td>
                <Td right>{formatPercent(p.margin)}</Td>
                <Td right>{formatHours(p.hours)}</Td>
                <Td>
                  <HealthBadge health={p.health} />
                </Td>
              </tr>
            ))}
          </Table>
        ) : (
          row && (
            <Empty title="No projects yet" action={<Button onClick={() => setDialog("project")}>Add project</Button>}>
              Add the retainer or project this client pays for.
            </Empty>
          )
        )}
      </Card>

      <Card
        title="Costs shared across this client"
        flush
        action={
          <Button variant="ghost" onClick={() => setDialog("cost")}>
            Add cost
          </Button>
        }
      >
        {!costs ? <Loading /> : costs.length ? <CostTable costs={costs} /> : <p className="px-4 pb-5 text-[15px] text-muted sm:px-5">Tools or contractors that serve the whole client and not one project. Project costs are on each project&apos;s page.</p>}
      </Card>

      {client.notes && (
        <Card title="Notes">
          <p className="whitespace-pre-wrap break-words text-[15px]">{client.notes}</p>
        </Card>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={busy} onClick={() => void run(() => db.from("clients").update({ archived: !client.archived }).eq("id", id)).then(refresh)}>
          {client.archived ? "Restore client" : "Archive client"}
        </Button>
        <Button variant="ghost" className="!text-critical" onClick={() => setDialog("delete")}>
          Delete client
        </Button>
      </div>

      {dialog === "edit" && <ClientForm client={client} onClose={close} />}
      {dialog === "project" && <ProjectForm clientId={id} onClose={close} />}
      {dialog === "cost" && <CostForm clientId={id} onClose={close} />}
      {dialog === "delete" && (
        <ConfirmDialog
          title={`Delete ${client.name}?`}
          action={() => db.from("clients").delete().eq("id", id)}
          onDone={async () => {
            router.replace("/app/clients");
            await refresh();
          }}
          onClose={close}
        >
          This also deletes its projects, hours, revenue and costs, and changes your past totals. It can&apos;t be undone. To keep the history, archive the client instead.
        </ConfirmDialog>
      )}
    </>
  );
}
