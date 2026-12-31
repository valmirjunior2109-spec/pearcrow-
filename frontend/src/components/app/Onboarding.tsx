"use client";

import { useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { CURRENCIES } from "@/lib/agency/types";
import { localToday } from "@/lib/agency/dates";
import { loadSampleData } from "@/lib/agency/sample";
import { track } from "@/lib/analytics";
import { CheckField, ErrorNote, NumberField, SelectField, TextField, number, text, useSave } from "./kit";

/** The first screen after signing up: three answers, then either an empty workspace or sample data to look around. */
export function Onboarding({ db, onDone }: { db: SupabaseClient; onDone: () => Promise<void> }) {
  const { busy, error, run } = useSave();
  const [sample, setSample] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const ok = await run(async () => {
      const target = number(form, "target") ?? 50;
      const { data, error: failed } = await db
        .from("agencies")
        .insert({ name: text(form, "name"), currency: text(form, "currency"), target_margin: target, alert_margin: Math.min(30, target), weekly_email: form.get("weekly") === "on" })
        .select("id")
        .single();
      if (failed) return { error: failed };
      if (sample) return loadSampleData(db, data.id as string, localToday());
    });
    if (ok) track("agency_created", { sample });
    // even if the sample data failed halfway, the agency exists: open it
    await onDone();
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-16">
      <Logo />
      <h1 className="mt-6 text-3xl font-bold">Set up your agency</h1>
      <p className="mt-2 text-muted">You can change all of this later in Settings.</p>
      <form onSubmit={submit} className="mt-6 space-y-5 rounded-xl border border-line bg-card p-5 sm:p-6">
        <TextField label="Agency name" name="name" required maxLength={120} autoComplete="organization" />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Currency" name="currency" defaultValue="USD">
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectField>
          <NumberField label="Target margin (%)" name="target" defaultValue={50} min={1} max={95} step={1} required hint="Client margin before overhead." />
        </div>
        <CheckField name="weekly" defaultChecked label="Email me on Mondays when a margin needs attention" hint="Nothing is sent when everything is on track." />
        <ErrorNote>{error}</ErrorNote>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy} onClick={() => setSample(false)}>
            {busy && !sample ? "Creating…" : "Create workspace"}
          </Button>
          <Button type="submit" variant="secondary" disabled={busy} onClick={() => setSample(true)}>
            {busy && sample ? "Loading…" : "Explore with sample data"}
          </Button>
        </div>
      </form>
    </div>
  );
}
