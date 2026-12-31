"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { clearWorkspace } from "@/lib/agency/sample";
import { CURRENCIES } from "@/lib/agency/types";
import { exportData, openStripe } from "@/lib/account-client";
import { planSummary } from "@/lib/billing";
import { useAgency } from "../AgencyProvider";
import { DeleteAccountDialog } from "../DeleteAccount";
import { Card, CheckField, ConfirmDialog, ErrorNote, NumberField, number, PageHeader, SelectField, text, TextField, useSave } from "../kit";

export function Settings() {
  const { db, session, subscription, agency, refresh } = useAgency();
  const { busy, error, setError, run } = useSave();
  const { busy: opening, error: openError, run: open } = useSave();
  const [saved, setSaved] = useState(false);
  const [dialog, setDialog] = useState<"clear" | "account" | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const target = number(form, "target") ?? 0;
    const alert = number(form, "alert") ?? 0;
    if (alert > target) return setError("The alert margin can't be higher than the target margin.");
    const ok = await run(() => db.from("agencies").update({ name: text(form, "name"), currency: text(form, "currency"), target_margin: target, alert_margin: alert, weekly_email: form.get("weekly") === "on" }).eq("id", agency.id));
    if (ok) {
      await refresh();
      setSaved(true);
    }
  }

  return (
    <>
      <PageHeader title="Settings" />
      <form onSubmit={submit} onChange={() => setSaved(false)}>
        <Card title="Agency">
          <div className="max-w-xl space-y-5">
            <TextField label="Agency name" name="name" required maxLength={120} defaultValue={agency.name} />
            <SelectField label="Currency" name="currency" defaultValue={agency.currency} hint="Changes the symbol only. Amounts are not converted.">
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </SelectField>
            <div className="grid gap-5 sm:grid-cols-2">
              <NumberField label="Target margin (%)" name="target" required min={1} max={95} defaultValue={agency.target_margin} hint="At or above it, a client is healthy." />
              <NumberField label="Alert margin (%)" name="alert" required min={0} max={95} defaultValue={agency.alert_margin} hint="Below it, you get an alert." />
            </div>
            <CheckField name="weekly" defaultChecked={agency.weekly_email} label="Weekly email" hint={`Mondays, to ${session.user.email}, only when something needs attention.`} />
            <ErrorNote>{error}</ErrorNote>
            <div className="flex items-center gap-4">
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </Button>
              <span role="status" className="text-[15px] text-muted">
                {saved ? "Saved." : ""}
              </span>
            </div>
          </div>
        </Card>
      </form>

      <Card title="Plan and billing">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[15px]">
          <p className="max-w-prose">{planSummary(subscription)}</p>
          <Button variant="secondary" disabled={opening} onClick={() => void open(() => openStripe(db, "/api/billing/portal"))}>
            {opening ? "Opening…" : "Manage billing"}
          </Button>
        </div>
        <p className="mt-2 text-[14px] text-muted">Change your card, see invoices or cancel on Stripe&apos;s secure page.</p>
        <ErrorNote>{openError}</ErrorNote>
      </Card>

      <Card title="Account">
        <p className="text-[15px]">
          Signed in as <strong className="font-semibold">{session.user.email}</strong>. <Link href="/update-password">Change password</Link>
        </p>
      </Card>

      <Card title="Data">
        <div className="space-y-4 text-[15px]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <p className="max-w-prose">Download everything in this account as one file.</p>
            <Button variant="secondary" disabled={opening} onClick={() => void open(() => exportData(db))}>
              Export data
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-prose">Delete every client, project, hour, cost and teammate, and start clean. Use it to clear the sample data.</p>
            <Button variant="secondary" onClick={() => setDialog("clear")}>
              Clear workspace
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="max-w-prose">Delete your account, the agency and all its data for good.</p>
            <Button variant="ghost" className="!text-critical" onClick={() => setDialog("account")}>
              Delete account
            </Button>
          </div>
        </div>
      </Card>

      {dialog === "clear" && (
        <ConfirmDialog title="Clear the whole workspace?" confirm="Delete everything" action={() => clearWorkspace(db, agency.id)} onDone={refresh} onClose={() => setDialog(null)}>
          All clients, projects, hours, revenue, costs and teammates of {agency.name} are deleted, real or sample. Your settings stay. It can&apos;t be undone.
        </ConfirmDialog>
      )}
      {dialog === "account" && <DeleteAccountDialog db={db} onClose={() => setDialog(null)} />}
    </>
  );
}
