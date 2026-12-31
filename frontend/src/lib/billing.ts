/** The plan, in one place: the site, the app, the terms and Stripe all read the price and the trial from here. */

export const PRICE_USD = 49;
export const TRIAL_DAYS = 14;
export const PRICE_LABEL = `$${PRICE_USD}/month`;

export interface Subscription {
  status: string | null;
  trial_end: string | null;
  current_period_end: string | null;
  cancel_at: string | null;
  stripe_subscription_id: string | null;
}

/** past_due: a payment failed and Stripe is still retrying it. */
const OPEN = ["trialing", "active", "past_due"];
const GRACE_MS = 3 * 86_400_000;

/** Same rule as has_plan() in supabase/migrations/20261231000200_agency_billing.sql, which is what really enforces it. */
export function hasAccess(sub: Subscription | null, now = Date.now()): boolean {
  return Boolean(sub?.status && OPEN.includes(sub.status) && sub.current_period_end && Date.parse(sub.current_period_end) + GRACE_MS > now);
}

/** The period is over and no news of a renewal arrived: ask Stripe. */
export function isStale(sub: Subscription | null, now = Date.now()): boolean {
  return Boolean(sub?.status && OPEN.includes(sub.status) && sub.current_period_end && Date.parse(sub.current_period_end) < now);
}

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");

/** Where the plan stands, in one sentence. */
export function planSummary(sub: Subscription): string {
  if (sub.status === "past_due") return "Your last payment failed. Update your card to keep access.";
  if (sub.cancel_at) return `Canceled. You keep access until ${day(sub.cancel_at)} and won't be charged again.`;
  if (sub.status === "trialing") return `Free trial until ${day(sub.trial_end)}. Then ${PRICE_LABEL}.`;
  return `${PRICE_LABEL}. Renews on ${day(sub.current_period_end)}.`;
}
