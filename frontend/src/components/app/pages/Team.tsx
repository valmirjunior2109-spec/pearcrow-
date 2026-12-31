"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { TeamMember } from "@/lib/agency/types";
import { useAgency } from "../AgencyProvider";
import { MemberForm } from "../forms";
import { Card, ConfirmDialog, Empty, ErrorNote, PageHeader, RowButton, Table, Td, useSave } from "../kit";

export function Team() {
  const { db, members, money2, refresh } = useAgency();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [deleting, setDeleting] = useState<TeamMember | null>(null);
  const { busy, error, run } = useSave();
  const sorted = [...members].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
  return (
    <>
      <PageHeader title="Team" description="Who does the work and what an hour of it costs you. Only you see these rates.">
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" className="h-4 w-4" /> Add teammate
        </Button>
      </PageHeader>
      <ErrorNote>{error}</ErrorNote>
      <Card flush>
        {sorted.length ? (
          <Table label="Team" head={["Name", "Role", { label: "Cost per hour", right: true }, "Status", ""]}>
            {sorted.map((m) => (
              <tr key={m.id}>
                <Td className="font-medium">{m.name}</Td>
                <Td className="text-muted">{m.role}</Td>
                <Td right>{money2(m.hourly_cost)}</Td>
                <Td className="text-muted">{m.active ? "Active" : "Inactive"}</Td>
                <Td className="whitespace-nowrap py-1 text-right">
                  <Button variant="ghost" className="!px-3" disabled={busy} onClick={() => void run(() => db.from("team_members").update({ active: !m.active }).eq("id", m.id)).then(refresh)}>
                    {m.active ? "Deactivate" : "Activate"}
                  </Button>
                  <RowButton label={`Edit ${m.name}`} onClick={() => setEditing(m)}>
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </RowButton>
                  <RowButton label={`Delete ${m.name}`} onClick={() => setDeleting(m)}>
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </RowButton>
                </Td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty title="Nobody here yet" action={<Button onClick={() => setAdding(true)}>Add teammate</Button>}>
            Include yourself: owner hours are the cost agencies forget most. Freelancers paid by the hour can go here too.
          </Empty>
        )}
      </Card>
      {adding && <MemberForm onClose={() => setAdding(false)} />}
      {editing && <MemberForm member={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog title={`Delete ${deleting.name}?`} action={() => db.from("team_members").delete().eq("id", deleting.id)} onDone={refresh} onClose={() => setDeleting(null)}>
          Only possible if they have no hours logged. Otherwise deactivate them, so past margins stay right.
        </ConfirmDialog>
      )}
    </>
  );
}
