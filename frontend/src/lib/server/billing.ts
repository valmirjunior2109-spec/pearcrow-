import Stripe from "stripe";
import type { User } from "@supabase/supabase-js";
import { PRICE_USD, TRIAL_DAYS } from "@/lib/billing";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { ConfigError, db } from "./db";
import { bearer } from "./request";

/** Subscriptions on Stripe. Stripe is the source of truth; agency_subscriptions is a copy the database rules can read. */

let client: Stripe | null = null;
export function stripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) throw new ConfigError("STRIPE_SECRET_KEY is not set.");
  // STRIPE_API_BASE only for local tests against a fake Stripe. Empty in production.
  const base = process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null;
  client = new Stripe(key, base ? { host: base.hostname, port: Number(base.port), protocol: base.protocol.replace(":", "") as "http" | "https" } : undefined);
  return client;
}

/** The signed-in user of a request, or null. */
export async function userOf(request: Request): Promise<User | null> {
  const token = bearer(request);
  if (!token) return null;
  const { data, error } = await db().auth.getUser(token);
  return error ? null : data.user;
}

/** The price is found by its key and created on the first checkout, so what Stripe charges is always what the site says. */
async function priceId(): Promise<string> {
  const key = `pearcrow_agency_monthly_usd_${PRICE_USD}`;
  const found = await stripe().prices.list({ lookup_keys: [key], active: true, limit: 1 });
  if (found.data[0]) return found.data[0].id;
  const price = await stripe().prices.create(
    { currency: "usd", unit_amount: PRICE_USD * 100, recurring: { interval: "month" }, lookup_key: key, product_data: { name: SITE_NAME } },
    { idempotencyKey: key },
  );
  return price.id;
}

async function customerOf(userId: string): Promise<string | null> {
  const { data, error } = await db().from("agency_subscriptions").select("stripe_customer_id").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.stripe_customer_id as string | undefined) ?? null;
}

const OPEN: Stripe.Subscription.Status[] = ["trialing", "active", "past_due"];
const iso = (seconds: number | null | undefined) => (seconds ? new Date(seconds * 1000).toISOString() : null);

/**
 * Copies the customer's current subscription from Stripe. It always asks for the present state, so notices that arrive
 * twice, late or out of order give the same result. False when the customer isn't one of ours.
 */
export async function syncCustomer(customer: string): Promise<boolean> {
  const { data } = await stripe().subscriptions.list({ customer, status: "all", limit: 100 });
  // Stripe lists the newest first
  const sub = data.find((s) => OPEN.includes(s.status)) ?? data[0];
  const row = sub
    ? {
        stripe_subscription_id: sub.id,
        status: sub.status,
        trial_end: iso(sub.trial_end),
        current_period_end: iso(sub.items.data[0]?.current_period_end),
        cancel_at: iso(sub.cancel_at ?? (sub.cancel_at_period_end ? sub.items.data[0]?.current_period_end : null)),
      }
    : {};
  const { data: saved, error } = await db()
    .from("agency_subscriptions")
    .update({ ...row, updated_at: new Date().toISOString() })
    .eq("stripe_customer_id", customer)
    .select("user_id");
  if (error) throw new Error(error.message);
  return saved.length > 0;
}

export async function syncUser(userId: string): Promise<void> {
  const customer = await customerOf(userId);
  if (customer) await syncCustomer(customer);
}

/** One trial per email, even after deleting the account and signing up again. */
async function hadPlan(email: string): Promise<boolean> {
  const customers = await stripe().customers.list({ email, limit: 20 });
  // customers of the earlier products share this Stripe account and don't count
  for (const customer of customers.data.filter((c) => c.metadata?.product === "agency")) {
    const { data } = await stripe().subscriptions.list({ customer: customer.id, status: "all", limit: 1 });
    if (data.length) return true;
  }
  return false;
}

async function closeOpenCheckouts(customer: string): Promise<void> {
  const open = await stripe().checkout.sessions.list({ customer, status: "open", limit: 20 });
  await Promise.all(open.data.map((s) => stripe().checkout.sessions.expire(s.id)));
}

export type Checkout = { url: string } | { refused: "ALREADY_SUBSCRIBED" | "TRIAL_USED" };

/** `trial`: what the button the person clicked promised. When it can't be kept, nothing starts: the screen explains first. */
export async function startCheckout(user: User, trial: boolean): Promise<Checkout> {
  const email = user.email!;
  let customer = await customerOf(user.id);
  if (customer) {
    const { data } = await stripe().subscriptions.list({ customer, status: "all", limit: 100 });
    if (data.some((s) => OPEN.includes(s.status))) {
      await syncCustomer(customer);
      return { refused: "ALREADY_SUBSCRIBED" };
    }
  }
  if (trial && (await hadPlan(email))) return { refused: "TRIAL_USED" };
  if (!customer) {
    customer = (await stripe().customers.create({ email, metadata: { product: "agency", user_id: user.id } }, { idempotencyKey: `agency-customer-${user.id}-${email}` })).id;
    const { error } = await db().from("agency_subscriptions").upsert({ user_id: user.id, stripe_customer_id: customer }, { onConflict: "user_id" });
    if (error) throw new Error(error.message);
  }
  // a checkout left open in another tab could otherwise become a second subscription
  await closeOpenCheckouts(customer);
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: user.id,
    line_items: [{ price: await priceId(), quantity: 1 }],
    payment_method_collection: "always",
    subscription_data: { metadata: { product: "agency", user_id: user.id }, ...(trial ? { trial_period_days: TRIAL_DAYS } : {}) },
    success_url: `${SITE_URL}/app?checkout=done`,
    cancel_url: `${SITE_URL}/app`,
  });
  return { url: session.url! };
}

/** The Stripe page to change the card, see invoices and cancel. Null for someone who never subscribed. */
export async function portalUrl(userId: string): Promise<string | null> {
  const customer = await customerOf(userId);
  if (!customer) return null;
  const configurations = await stripe().billingPortal.configurations.list({ active: true, limit: 100 });
  const configuration =
    configurations.data.find((c) => c.metadata?.product === "agency") ??
    (await stripe().billingPortal.configurations.create({
      metadata: { product: "agency" },
      business_profile: { privacy_policy_url: `${SITE_URL}/privacy`, terms_of_service_url: `${SITE_URL}/terms` },
      features: { invoice_history: { enabled: true }, payment_method_update: { enabled: true }, subscription_cancel: { enabled: true, mode: "at_period_end" } },
    }));
  const session = await stripe().billingPortal.sessions.create({ customer, configuration: configuration.id, return_url: `${SITE_URL}/app/settings?billing=updated` });
  return session.url;
}

/** Before an account is deleted: nobody can be charged for an account that no longer exists. Throws if Stripe doesn't confirm. */
export async function cancelNow(userId: string): Promise<void> {
  const customer = await customerOf(userId);
  if (!customer) return;
  await closeOpenCheckouts(customer);
  const { data } = await stripe().subscriptions.list({ customer, status: "all", limit: 100 });
  for (const sub of data) if (!["canceled", "incomplete_expired"].includes(sub.status)) await stripe().subscriptions.cancel(sub.id);
}
