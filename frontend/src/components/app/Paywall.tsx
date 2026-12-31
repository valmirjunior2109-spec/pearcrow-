"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { exportData, openStripe } from "@/lib/account-client";
import { track } from "@/lib/analytics";
import { PRICE_LABEL, PRICE_USD, TRIAL_DAYS, type Subscription } from "@/lib/billing";
import { DeleteAccountDialog } from "./DeleteAccount";
import { ErrorNote } from "./kit";

const INCLUDED = ["Unlimited clients, projects and hours", "Margins by client and by project", "Retainer hours, renewals and low-margin alerts", "Weekly email when something needs attention"];

/** What a signed-in person without a plan sees: start the trial, or subscribe again. */
export function Paywall({ db, subscription }: { db: SupabaseClient; subscription: Subscription | null }) {
  const returning = Boolean(subscription?.stripe_subscription_id);
  const [trialUsed, setTrialUsed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const trial = !returning && !trialUsed;

  async function run(action: () => Promise<{ url?: string; error: { message: string; code?: string } | null }>) {
    setBusy(true);
    setError(null);
    const { url, error: failed } = await action();
    if (failed?.code === "ALREADY_SUBSCRIBED") return window.location.reload();
    if (failed) {
      if (failed.code === "TRIAL_USED") setTrialUsed(true);
      setError(failed.message);
    }
    // on the way to Stripe the button stays busy until the page changes
    if (!url) setBusy(false);
  }

  return (
    <main id="main" className="mx-auto max-w-lg px-4 py-10 sm:py-16">
      <div className="flex items-center justify-between">
        <Logo />
        <Button variant="ghost" className="!px-3" onClick={() => void db.auth.signOut({ scope: "local" })}>
          Sign out
        </Button>
      </div>
      <h1 className="mt-6 text-3xl font-bold">{returning ? "Your plan has ended" : trial ? `Start your ${TRIAL_DAYS}-day free trial` : "Subscribe to Pearcrow"}</h1>
      {returning && <p className="mt-2 text-muted">Your data is still here. Subscribe again to pick up where you left off.</p>}
      <div className="mt-6 rounded-xl border border-line bg-card p-5 sm:p-6">
        <p>
          <strong className="text-4xl font-bold tabular-nums">${PRICE_USD}</strong> <span className="text-muted">per month, in US dollars</span>
        </p>
        <ul className="mt-5 space-y-2.5">
          {INCLUDED.map((item) => (
            <li key={item} className="flex gap-2.5">
              <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-accent" />
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-6 space-y-4">
          <ErrorNote>{error}</ErrorNote>
          <Button
            className="w-full"
            disabled={busy}
            onClick={() => {
              track("checkout_started", { trial });
              void run(() => openStripe(db, "/api/billing/checkout", { trial }));
            }}
          >
            {busy ? "One moment…" : trial ? "Start free trial" : `Subscribe for ${PRICE_LABEL}`}
          </Button>
          <p className="text-[14px] text-muted">
            {trial ? `You add a card now and pay nothing today. After ${TRIAL_DAYS} days it's ${PRICE_LABEL} until you cancel. Cancel in Settings before then and you won't be charged.` : `You're charged $${PRICE_USD} today and every month until you cancel. Cancel anytime in Settings.`}
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-x-2">
        {returning && (
          <>
            <Button variant="ghost" className="!px-3" disabled={busy} onClick={() => void run(() => openStripe(db, "/api/billing/portal"))}>
              Invoices and card
            </Button>
            <Button variant="ghost" className="!px-3" disabled={busy} onClick={() => void run(() => exportData(db))}>
              Export my data
            </Button>
          </>
        )}
        <Button variant="ghost" className="!px-3 !text-critical" onClick={() => setDeleting(true)}>
          Delete account
        </Button>
      </div>
      {deleting && <DeleteAccountDialog db={db} onClose={() => setDeleting(false)} />}
    </main>
  );
}
