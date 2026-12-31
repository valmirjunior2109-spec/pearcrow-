"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { formatDay } from "@/lib/agency/dates";
import { fetchAll, friendlyError } from "@/lib/agency/data";
import { CATEGORY_LABELS, type Cost } from "@/lib/agency/types";
import { useAgency } from "../AgencyProvider";
import { CostForm } from "../forms";
import { ConfirmDialog, RowButton, Table, Td } from "../kit";

/** The costs of the agency, a client (its own and its projects') or a project, reloaded after every change. */
export function useCosts(filter: { projectId?: string; clientId?: string } = {}) {
  const { db, version } = useAgency();
  const [costs, setCosts] = useState<Cost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { projectId, clientId } = filter;
  const load = useCallback(
    () =>
      fetchAll<Cost>((a, b) => {
        let query = db.from("costs").select("*");
        if (projectId) query = query.eq("project_id", projectId);
        if (clientId) query = query.eq("client_id", clientId);
        return query.order("incurred_on", { ascending: false }).order("id").range(a, b);
      }),
    [db, projectId, clientId],
  );
  useEffect(() => {
    let live = true;
    load()
      .then((rows) => live && setCosts(rows))
      .catch((reason: Error) => live && setError(friendlyError(reason)));
    return () => {
      live = false;
    };
  }, [load, version]);
  return { costs, error };
}

export function CostTable({ costs, showScope }: { costs: Cost[]; showScope?: boolean }) {
  const { db, money2, clientName, projectLabel, refresh } = useAgency();
  const [editing, setEditing] = useState<Cost | null>(null);
  const [deleting, setDeleting] = useState<Cost | null>(null);
  const scope = (c: Cost) => (c.project_id ? projectLabel(c.project_id) : c.client_id ? `${clientName(c.client_id)} · all projects` : "Overhead");
  return (
    <>
      <Table label="Costs" head={["Description", ...(showScope ? ["For"] : []), "Category", "When", { label: "Amount", right: true }, ""]}>
        {costs.map((cost) => (
          <tr key={cost.id}>
            <Td className="min-w-[150px] font-medium">{cost.description}</Td>
            {showScope && <Td className="min-w-[170px] text-muted">{scope(cost)}</Td>}
            <Td className="text-muted">{CATEGORY_LABELS[cost.category]}</Td>
            <Td className="whitespace-nowrap text-muted">{cost.recurrence === "monthly" ? `Monthly from ${formatDay(cost.incurred_on)}${cost.ends_on ? ` to ${formatDay(cost.ends_on)}` : ""}` : formatDay(cost.incurred_on)}</Td>
            <Td right>
              {money2(cost.amount)}
              {cost.recurrence === "monthly" && <span className="text-muted"> /mo</span>}
            </Td>
            <Td className="whitespace-nowrap py-1 text-right">
              <RowButton label={`Edit ${cost.description}`} onClick={() => setEditing(cost)}>
                <Pencil aria-hidden="true" className="h-4 w-4" />
              </RowButton>
              <RowButton label={`Delete ${cost.description}`} onClick={() => setDeleting(cost)}>
                <Trash2 aria-hidden="true" className="h-4 w-4" />
              </RowButton>
            </Td>
          </tr>
        ))}
      </Table>
      {editing && <CostForm cost={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog title="Delete this cost?" action={() => db.from("costs").delete().eq("id", deleting.id)} onDone={refresh} onClose={() => setDeleting(null)}>
          {deleting.recurrence === "monthly" ? "It disappears from every past month too. If you just stopped paying it, edit it and set an end date instead." : "It stops counting in every margin."}
        </ConfirmDialog>
      )}
    </>
  );
}
