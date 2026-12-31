"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { clearWorkspace } from "@/lib/agency/sample";
import { CURRENCIES } from "@/lib/agency/types";
import { useAgency } from "../AgencyProvider";
import { Card, CheckField, ConfirmDialog, ErrorNote, NumberField, number, PageHeader, SelectField, text, TextField, useSave } from "../kit";

export function Settings() {
  const { db, session, agency, refresh } = useAgency();
  const { busy, error, setError, run } = useSave();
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

  async function deleteAccount() {
    const { data } = await db.auth.getSession();
    const response = await fetch("/api/account", { method: "DELETE", headers: { authorization: `Bearer ${data.session?.access_token ?? ""}` } });
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      return { error: { message: body.error?.message ?? "We couldn't delete the account. Please try again." } };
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

      <Card title="Account">
        <p className="text-[15px]">
          Signed in as <strong className="font-semibold">{session.user.email}</strong>. <Link href="/update-password">Change password</Link>
        </p>
      </Card>

      <Card title="Data">
        <div className="space-y-4 text-[15px]">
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
      {dialog === "account" && (
        <ConfirmDialog
          title="Delete your account?"
          confirm="Delete account"
          action={deleteAccount}
          onDone={async () => {
            await db.auth.signOut({ scope: "local" });
            // a full load on purpose: nothing of the deleted agency stays in memory
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/");
          }}
          onClose={() => setDialog(null)}
        >
          {agency.name} and everything in it are deleted right away. It can&apos;t be undone. Export your clients and projects as CSV first if you need them.
        </ConfirmDialog>
      )}
    </>
  );
}
