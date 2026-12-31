import type Stripe from "stripe";
import { stripe, syncCustomer } from "@/lib/server/billing";

export const runtime = "nodejs";

/**
 * Notices from Stripe: customer.subscription.* and invoice.* events. Each one only says whose plan to read again.
 * STRIPE_FOUNDING_WEBHOOK_SECRET is the earlier name of the secret of this same address.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() || process.env.STRIPE_FOUNDING_WEBHOOK_SECRET?.trim();
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  const customer = (event.data.object as { customer?: string | { id: string } | null }).customer;
  if (!/^(customer\.subscription|invoice)\./.test(event.type) || !customer) return Response.json({ ignored: true });
  try {
    // false: a customer of an earlier product on the same Stripe account
    return Response.json({ synced: await syncCustomer(typeof customer === "string" ? customer : customer.id) });
  } catch (error) {
    console.error("stripe webhook failed", event.type, error instanceof Error ? error.message : error);
    // 500: Stripe tries again later
    return new Response("Webhook handler failed", { status: 500 });
  }
}
