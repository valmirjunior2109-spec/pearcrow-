"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatHours, round2 } from "@/lib/agency/calc";
import { formatDay, monthEnd } from "@/lib/agency/dates";
import { fetchAll, friendlyError } from "@/lib/agency/data";
import type { TimeEntry } from "@/lib/agency/types";
import { track } from "@/lib/analytics";
import { useAgency } from "../AgencyProvider";
import { ProjectOptions, TimeForm } from "../forms";
import { Card, CheckField, ConfirmDialog, Empty, ErrorNote, FIELD, Loading, NumberField, number, PageHeader, RowButton, SelectField, Table, Td, text, TextField, useSave } from "../kit";

export function Time() {
  const { db, agency, projects, members, today, version, money, projectLabel, refresh } = useAgency();
  const wanted = useSearchParams().get("project");
  const [projectId, setProjectId] = useState(projects.some((p) => p.id === wanted) ? wanted! : "");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [person, setPerson] = useState("");
  const [entries, setEntries] = useState<TimeEntry[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<TimeEntry | null>(null);
  const [deleting, setDeleting] = useState<TimeEntry | null>(null);
  const [saved, setSaved] = useState("");
  const { busy, error, run } = useSave();
  const active = members.filter((m) => m.active);
  const open = projects.filter((p) => p.status === "active");
  const hourly = projects.find((p) => p.id === projectId)?.billing_type === "hourly";

  useEffect(() => {
    let live = true;
    if (!/^\d{4}-\d{2}$/.test(month)) return;
    fetchAll<TimeEntry>((a, b) => {
      let query = db.from("time_entries").select("*").gte("worked_on", `${month}-01`).lte("worked_on", monthEnd(`${month}-01`));
      if (person) query = query.eq("member_id", person);
      return query.order("worked_on", { ascending: false }).order("created_at", { ascending: false }).order("id").range(a, b);
    })
      .then((rows) => {
        if (!live) return;
        setEntries(rows);
        setLoadError(null);
      })
      .catch((reason: Error) => live && setLoadError(friendlyError(reason)));
    return () => {
      live = false;
    };
  }, [db, month, person, version]);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const hours = number(form, "hours");
    const ok = await run(() =>
      db.from("time_entries").insert({
        agency_id: agency.id,
        project_id: projectId,
        member_id: text(form, "member_id"),
        worked_on: text(form, "worked_on"),
        hours,
        note: text(form, "note"),
        billable: hourly ? form.get("billable") === "on" : true,
      }),
    );
    if (!ok) return setSaved("");
    track("time_logged");
    setSaved(`${formatHours(hours ?? 0)} h added to ${projectLabel(projectId)}.`);
    // the date, person and project stay, ready for the next line; "not billable" is always a choice for one line
    (element.elements.namedItem("hours") as HTMLInputElement).value = "";
    (element.elements.namedItem("note") as HTMLInputElement).value = "";
    const billable = element.querySelector<HTMLInputElement>('input[name="billable"]');
    if (billable) billable.checked = true;
    element.querySelector<HTMLInputElement>('input[name="hours"]')?.focus();
    await refresh();
  }

  const totalHours = round2(entries?.reduce((s, e) => s + e.hours, 0) ?? 0);
  const totalCost = round2(entries?.reduce((s, e) => s + e.hours * e.cost_rate, 0) ?? 0);

  return (
    <>
      <PageHeader title="Time" description="Hours are what turns a fee into a margin. Log them daily, or one line per person and week." />
      <Card title="Log hours">
        {!active.length || !open.length ? (
          <p className="text-[15px]">
            To log hours you need {!active.length && <Link href="/app/team">a teammate</Link>}
            {!active.length && !open.length && " and "}
            {!open.length && <Link href="/app/projects">an active project</Link>}.
          </p>
        ) : (
          <form onSubmit={add} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[150px_1fr_1.6fr_110px]">
              <TextField label="Date" name="worked_on" type="date" required max={today} defaultValue={today} />
              <SelectField label="Who" name="member_id" required defaultValue={active.length === 1 ? active[0].id : ""}>
                <option value="" disabled>
                  Choose
                </option>
                {active.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </SelectField>
              <SelectField label="Project" required value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                <option value="" disabled>
                  Choose
                </option>
                <ProjectOptions />
              </SelectField>
              <NumberField label="Hours" name="hours" required min="0.01" max={1000} />
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <div className="min-w-[220px] flex-1">
                <TextField label="Note (optional)" name="note" maxLength={500} />
              </div>
              {hourly && <CheckField name="billable" label="Billable" defaultChecked />}
              <Button type="submit" disabled={busy}>
                {busy ? "Adding…" : "Add hours"}
              </Button>
            </div>
            <ErrorNote>{error}</ErrorNote>
            <p role="status" className="text-[15px] text-muted empty:hidden">
              {saved}
            </p>
          </form>
        )}
      </Card>

      <ErrorNote>{loadError}</ErrorNote>
      <Card
        flush
        title={entries ? `${formatHours(totalHours)} hours, ${money(totalCost)} of labor` : "Hours"}
        action={
          <div className="flex flex-wrap gap-2">
            <input type="month" aria-label="Month" required value={month} onChange={(event) => event.target.value && setMonth(event.target.value)} className={`${FIELD} !w-auto`} />
            <select aria-label="Person" value={person} onChange={(event) => setPerson(event.target.value)} className={`${FIELD} !w-auto`}>
              <option value="">Everyone</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        }
      >
        {!entries ? (
          !loadError && <Loading />
        ) : entries.length ? (
          <Table label="Logged hours" head={["Date", "Who", "Project", "Note", { label: "Hours", right: true }, { label: "Cost", right: true }, ""]}>
            {entries.map((e) => (
              <tr key={e.id}>
                <Td className="whitespace-nowrap">{formatDay(e.worked_on)}</Td>
                <Td>{members.find((m) => m.id === e.member_id)?.name}</Td>
                <Td className="min-w-[180px]">
                  {projectLabel(e.project_id)}
                  {!e.billable && <span className="ml-2 text-[13px] text-muted">Not billable</span>}
                </Td>
                <Td className="min-w-[140px] break-words text-muted">{e.note}</Td>
                <Td right>{formatHours(e.hours)}</Td>
                <Td right>{money(e.hours * e.cost_rate)}</Td>
                <Td className="whitespace-nowrap py-1 text-right">
                  <RowButton label={`Edit ${formatHours(e.hours)} hours on ${formatDay(e.worked_on)}`} onClick={() => setEditing(e)}>
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </RowButton>
                  <RowButton label={`Delete ${formatHours(e.hours)} hours on ${formatDay(e.worked_on)}`} onClick={() => setDeleting(e)}>
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </RowButton>
                </Td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty title="No hours logged for this month" />
        )}
      </Card>
      {editing && <TimeForm entry={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog title="Delete these hours?" action={() => db.from("time_entries").delete().eq("id", deleting.id)} onDone={refresh} onClose={() => setDeleting(null)}>
          {formatHours(deleting.hours)} h on {projectLabel(deleting.project_id)}, {formatDay(deleting.worked_on)}.
        </ConfirmDialog>
      )}
    </>
  );
}
