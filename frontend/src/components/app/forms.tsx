"use client";

import { useState } from "react";
import { CATEGORY_LABELS, type BillingType, type Client, type Cost, type Project, type RetainerTerms, type RevenueEntry, type TeamMember, type TimeEntry } from "@/lib/agency/types";
import { track } from "@/lib/analytics";
import { useAgency } from "./AgencyProvider";
import { CheckField, Field, FIELD, FormDialog, number, NumberField, SelectField, text, TextField } from "./kit";

/** The create and edit forms. Each one writes straight to its table with the user's session. */

interface DialogProps {
  onClose: () => void;
  /** after a save, besides refreshing the app (e.g. reload the page's own list) */
  onSaved?: () => void;
}

export function ClientForm({ client, onClose, onSaved }: DialogProps & { client?: Client }) {
  const { db, agency, refresh } = useAgency();
  return (
    <FormDialog
      title={client ? "Edit client" : "Add client"}
      onClose={onClose}
      onSaved={async () => {
        await refresh();
        onSaved?.();
      }}
      save={(form) => {
        const row = { name: text(form, "name"), contact_name: text(form, "contact_name"), contact_email: text(form, "contact_email"), notes: text(form, "notes") };
        return client ? db.from("clients").update(row).eq("id", client.id) : db.from("clients").insert({ ...row, agency_id: agency.id });
      }}
    >
      <TextField label="Client name" name="name" required maxLength={120} defaultValue={client?.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Contact name (optional)" name="contact_name" maxLength={120} defaultValue={client?.contact_name ?? ""} />
        <TextField label="Contact email (optional)" name="contact_email" type="email" maxLength={254} defaultValue={client?.contact_email ?? ""} />
      </div>
      <Field label="Notes (optional)">{(id) => <textarea id={id} name="notes" rows={3} maxLength={2000} defaultValue={client?.notes ?? ""} className={`${FIELD} py-2`} />}</Field>
    </FormDialog>
  );
}

export function MemberForm({ member, onClose }: DialogProps & { member?: TeamMember }) {
  const { db, agency, refresh } = useAgency();
  const [cost, setCost] = useState(member ? String(member.hourly_cost) : "");
  const [yearly, setYearly] = useState("");
  const [hours, setHours] = useState("1500");
  const computed = Number(yearly) > 0 && Number(hours) > 0 ? (Number(yearly) / Number(hours)).toFixed(2) : null;
  const changed = member && cost !== "" && Number(cost) !== member.hourly_cost;
  return (
    <FormDialog
      title={member ? "Edit teammate" : "Add teammate"}
      onClose={onClose}
      onSaved={refresh}
      save={async (form) => {
        const row = { name: text(form, "name"), role: text(form, "role"), hourly_cost: Number(cost) };
        if (!member) return db.from("team_members").insert({ ...row, agency_id: agency.id });
        const saved = await db.from("team_members").update(row).eq("id", member.id);
        if (saved.error || form.get("past") !== "on") return saved;
        return db.from("time_entries").update({ cost_rate: row.hourly_cost }).eq("member_id", member.id);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" name="name" required maxLength={120} defaultValue={member?.name} />
        <TextField label="Role (optional)" name="role" maxLength={120} defaultValue={member?.role ?? ""} />
      </div>
      <NumberField label={`Cost per hour (${agency.currency})`} required value={cost} max={99999} onChange={(event) => setCost(event.target.value)} hint="What an hour of this person costs you: salary, taxes and benefits. Not what you bill the client." />
      <details className="rounded-md border border-line px-4 py-3 text-[15px]">
        <summary className="cursor-pointer font-medium">Work it out from a salary</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <NumberField label="Total cost per year" value={yearly} onChange={(event) => setYearly(event.target.value)} />
          <NumberField label="Working hours per year" value={hours} step={1} onChange={(event) => setHours(event.target.value)} />
        </div>
        {computed && (
          <button type="button" className="mt-3 min-h-11 font-semibold text-accent underline underline-offset-2" onClick={() => setCost(computed)}>
            Use {computed} per hour
          </button>
        )}
      </details>
      {changed && <CheckField name="past" label="Also correct the hours already logged" hint="Leave this off for a raise: past work keeps the cost it had. Turn it on to fix a wrong rate." />}
    </FormDialog>
  );
}

const TYPE_HELP: Record<BillingType, string> = {
  retainer: "A fee every month. Revenue counts day by day while the contract runs.",
  fixed: "One price for the whole project. Revenue is spread evenly from the start to the end date.",
  hourly: "You bill the hours. Revenue is the billable hours logged times the rate.",
};

export function ProjectForm({ project, clientId, type: initialType = "retainer", onClose, onSaved }: DialogProps & { project?: Project; clientId?: string; type?: BillingType }) {
  const { db, agency, clients, today, refresh } = useAgency();
  const [type, setType] = useState<BillingType>(project?.billing_type ?? initialType);
  const [start, setStart] = useState(project?.start_date ?? today);
  const options = clients.filter((c) => !c.archived || c.id === project?.client_id);
  const what = type === "retainer" ? "retainer" : "project";
  return (
    <FormDialog
      title={project ? `Edit ${what}` : type === "retainer" && initialType === "retainer" ? "Add retainer" : "Add project"}
      onClose={onClose}
      onSaved={async () => {
        if (!project) track("project_created", { type });
        await refresh();
        onSaved?.();
      }}
      save={(form) => {
        const row = {
          client_id: text(form, "client_id"),
          name: text(form, "name"),
          start_date: start,
          end_date: text(form, "end_date"),
          renewal_date: type === "retainer" ? text(form, "renewal_date") : null,
          fixed_fee: type === "fixed" ? number(form, "fixed_fee") : null,
          hourly_rate: type === "hourly" ? number(form, "hourly_rate") : null,
          budget_hours: type === "retainer" ? null : number(form, "budget_hours"),
        };
        if (project)
          return db
            .from("projects")
            .update(row)
            .eq("id", project.id)
            .then((saved) => (saved.error || form.get("past") !== "on" ? saved : db.from("time_entries").update({ bill_rate: row.hourly_rate }).eq("project_id", project.id)));
        if (type === "retainer")
          return db.rpc("create_retainer", {
            p_agency: agency.id,
            p_client: row.client_id,
            p_name: row.name,
            p_monthly_fee: number(form, "monthly_fee"),
            p_included_hours: number(form, "included_hours"),
            p_start: start,
            p_end: row.end_date,
            p_renewal: row.renewal_date,
          });
        return db.from("projects").insert({ ...row, agency_id: agency.id, billing_type: type });
      }}
    >
      {!project && (
        <SelectField label="How is it billed?" value={type} onChange={(event) => setType(event.target.value as BillingType)} hint={TYPE_HELP[type]}>
          <option value="retainer">Monthly retainer</option>
          <option value="fixed">Fixed fee</option>
          <option value="hourly">By the hour</option>
        </SelectField>
      )}
      <SelectField label="Client" name="client_id" required defaultValue={project?.client_id ?? clientId ?? ""}>
        <option value="" disabled>
          Choose a client
        </option>
        {options.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </SelectField>
      <TextField label="Name" name="name" required maxLength={120} defaultValue={project?.name} placeholder={type === "retainer" ? "SEO retainer" : "Website redesign"} />
      {type === "retainer" && !project && (
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label={`Monthly fee (${agency.currency})`} name="monthly_fee" required />
          <NumberField label="Hours included per month (optional)" name="included_hours" min="0.01" hint="Get warned when the team goes over." />
        </div>
      )}
      {type === "fixed" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label={`Total fee (${agency.currency})`} name="fixed_fee" required defaultValue={project?.fixed_fee ?? undefined} />
          <NumberField label="Budgeted hours (optional)" name="budget_hours" min="0.01" defaultValue={project?.budget_hours ?? undefined} />
        </div>
      )}
      {type === "hourly" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label={`Bill rate per hour (${agency.currency})`} name="hourly_rate" required defaultValue={project?.hourly_rate ?? undefined} hint={project ? "A new rate applies to hours logged from now on." : undefined} />
          <NumberField label="Budgeted hours (optional)" name="budget_hours" min="0.01" defaultValue={project?.budget_hours ?? undefined} />
          {project && <CheckField name="past" label="Also correct the rate of hours already logged" />}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Start date" type="date" required value={start} onChange={(event) => setStart(event.target.value)} />
        <TextField label={type === "fixed" ? "End date" : "End date (optional)"} name="end_date" type="date" min={start} required={type === "fixed" || (project?.billing_type === "retainer" && project.status === "completed")} defaultValue={project?.end_date ?? ""} />
      </div>
      {type === "retainer" && <TextField label="Renewal date (optional)" name="renewal_date" type="date" defaultValue={project?.renewal_date ?? ""} hint="You get a reminder with the current margin 30 days before." />}
    </FormDialog>
  );
}

export function TermsForm({ project, terms, onClose }: DialogProps & { project: Project; terms: RetainerTerms | null }) {
  const { db, agency, today, refresh } = useAgency();
  return (
    <FormDialog
      title="Change the fee"
      onClose={onClose}
      onSaved={refresh}
      save={(form) =>
        // the same start date again corrects those terms instead of adding a second line
        db.from("retainer_terms").upsert(
          { agency_id: agency.id, project_id: project.id, effective_from: text(form, "effective_from"), monthly_fee: number(form, "monthly_fee"), included_hours: number(form, "included_hours") },
          { onConflict: "project_id,effective_from" },
        )
      }
    >
      <TextField label="Applies from" name="effective_from" type="date" required min={project.start_date} defaultValue={today < project.start_date ? project.start_date : today} hint="Earlier months keep the fee they had. To correct a fee, use the date it started." />
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField label={`Monthly fee (${agency.currency})`} name="monthly_fee" required defaultValue={terms?.monthly_fee} />
        <NumberField label="Hours included per month (optional)" name="included_hours" min="0.01" defaultValue={terms?.included_hours ?? undefined} />
      </div>
    </FormDialog>
  );
}

export function EndProjectForm({ project, onClose }: DialogProps & { project: Project }) {
  const { db, today, refresh } = useAgency();
  const retainer = project.billing_type === "retainer";
  return (
    <FormDialog
      title={retainer ? "End this retainer" : "Mark as completed"}
      submit={retainer ? "End retainer" : "Mark completed"}
      onClose={onClose}
      onSaved={refresh}
      save={(form) => db.from("projects").update({ status: "completed", ...(retainer ? { end_date: text(form, "end_date") } : {}) }).eq("id", project.id)}
    >
      <p className="text-[15px]">{retainer ? "The fee stops counting after the last day. Its history and margins stay." : "It leaves the active list and stops raising alerts. Its history and margins stay."}</p>
      {retainer && <TextField label="Last day" name="end_date" type="date" required min={project.start_date} defaultValue={project.end_date ?? (today < project.start_date ? project.start_date : today)} />}
    </FormDialog>
  );
}

/** Options for a project picker, grouped by client. */
export function ProjectOptions({ include }: { include?: string }) {
  const { clients, projects } = useAgency();
  return clients.map((client) => {
    const own = projects.filter((p) => p.client_id === client.id && (p.id === include || (p.status === "active" && !client.archived)));
    if (!own.length) return null;
    return (
      <optgroup key={client.id} label={client.name}>
        {own.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </optgroup>
    );
  });
}

export function CostForm({ cost, projectId, clientId, onClose, onSaved }: DialogProps & { cost?: Cost; projectId?: string; clientId?: string }) {
  const { db, agency, clients, today, refresh } = useAgency();
  const [scope, setScope] = useState(cost ? (cost.project_id ? "project" : cost.client_id ? "client" : "overhead") : projectId ? "project" : clientId ? "client" : "project");
  const [recurrence, setRecurrence] = useState(cost?.recurrence ?? "once");
  const [start, setStart] = useState(cost?.incurred_on ?? today);
  return (
    <FormDialog
      title={cost ? "Edit cost" : "Add cost"}
      onClose={onClose}
      onSaved={async () => {
        await refresh();
        onSaved?.();
      }}
      save={(form) => {
        const row = {
          description: text(form, "description"),
          category: text(form, "category"),
          amount: number(form, "amount"),
          recurrence,
          incurred_on: start,
          ends_on: recurrence === "monthly" ? text(form, "ends_on") : null,
          project_id: scope === "project" ? text(form, "project_id") : null,
          client_id: scope === "client" ? text(form, "client_id") : null,
        };
        return cost ? db.from("costs").update(row).eq("id", cost.id) : db.from("costs").insert({ ...row, agency_id: agency.id });
      }}
    >
      <TextField label="Description" name="description" required maxLength={200} defaultValue={cost?.description} placeholder="Freelance copywriter" />
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField label={`Amount (${agency.currency})`} name="amount" required min="0.01" defaultValue={cost?.amount} />
        <SelectField label="Category" name="category" defaultValue={cost?.category ?? "contractor"}>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>
      <SelectField label="What is it for?" value={scope} onChange={(event) => setScope(event.target.value)} hint={scope === "overhead" ? "Overhead lowers the agency's net profit, not a client's margin. Don't add salaries of people who log hours: they already count as labor." : undefined}>
        <option value="project">A project or retainer</option>
        <option value="client">A client, across their projects</option>
        <option value="overhead">The agency (overhead)</option>
      </SelectField>
      {scope === "project" && (
        <SelectField label="Project" name="project_id" required defaultValue={cost?.project_id ?? projectId ?? ""}>
          <option value="" disabled>
            Choose a project
          </option>
          <ProjectOptions include={cost?.project_id ?? projectId} />
        </SelectField>
      )}
      {scope === "client" && (
        <SelectField label="Client" name="client_id" required defaultValue={cost?.client_id ?? clientId ?? ""}>
          <option value="" disabled>
            Choose a client
          </option>
          {clients
            .filter((c) => !c.archived || c.id === cost?.client_id)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </SelectField>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="How often?" value={recurrence} onChange={(event) => setRecurrence(event.target.value as "once" | "monthly")}>
          <option value="once">One time</option>
          <option value="monthly">Every month</option>
        </SelectField>
        <TextField label={recurrence === "monthly" ? "Starts on" : "Date"} type="date" required value={start} onChange={(event) => setStart(event.target.value)} />
      </div>
      {recurrence === "monthly" && <TextField label="Ends on (optional)" name="ends_on" type="date" min={start} defaultValue={cost?.ends_on ?? ""} hint="Leave empty while you're still paying it." />}
    </FormDialog>
  );
}

export function RevenueForm({ entry, projectId, onClose, onSaved }: DialogProps & { entry?: RevenueEntry; projectId: string }) {
  const { db, agency, today, refresh } = useAgency();
  return (
    <FormDialog
      title={entry ? "Edit extra revenue" : "Add extra revenue"}
      onClose={onClose}
      onSaved={async () => {
        await refresh();
        onSaved?.();
      }}
      save={(form) => {
        const row = { description: text(form, "description"), amount: number(form, "amount"), received_on: text(form, "received_on") };
        return entry ? db.from("revenue_entries").update(row).eq("id", entry.id) : db.from("revenue_entries").insert({ ...row, agency_id: agency.id, project_id: projectId });
      }}
    >
      <p className="text-[15px] text-muted">For anything on top of the contract: change orders, extra pages, reimbursed ad spend. The fee itself is already counted. Use a negative amount for a discount or refund.</p>
      <TextField label="Description" name="description" required maxLength={200} defaultValue={entry?.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField label={`Amount (${agency.currency})`} name="amount" required min={undefined} defaultValue={entry?.amount} />
        <TextField label="Date" name="received_on" type="date" required defaultValue={entry?.received_on ?? today} />
      </div>
    </FormDialog>
  );
}

export function TimeForm({ entry, onClose, onSaved }: DialogProps & { entry: TimeEntry }) {
  const { db, projects, members, today, refresh } = useAgency();
  const [projectId, setProjectId] = useState(entry.project_id);
  const hourly = projects.find((p) => p.id === projectId)?.billing_type === "hourly";
  return (
    <FormDialog
      title="Edit hours"
      onClose={onClose}
      onSaved={async () => {
        await refresh();
        onSaved?.();
      }}
      save={(form) =>
        db
          .from("time_entries")
          .update({ worked_on: text(form, "worked_on"), member_id: text(form, "member_id"), project_id: projectId, hours: number(form, "hours"), note: text(form, "note"), billable: hourly ? form.get("billable") === "on" : true })
          .eq("id", entry.id)
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Date" name="worked_on" type="date" required max={today} defaultValue={entry.worked_on} />
        <NumberField label="Hours" name="hours" required min="0.01" max={1000} defaultValue={entry.hours} />
      </div>
      <SelectField label="Who" name="member_id" required defaultValue={entry.member_id}>
        {members
          .filter((m) => m.active || m.id === entry.member_id)
          .map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
      </SelectField>
      <SelectField label="Project" required value={projectId} onChange={(event) => setProjectId(event.target.value)}>
        <ProjectOptions include={entry.project_id} />
      </SelectField>
      <TextField label="Note (optional)" name="note" maxLength={500} defaultValue={entry.note ?? ""} />
      {hourly && <CheckField name="billable" label="Billable" defaultChecked={entry.billable} />}
    </FormDialog>
  );
}
