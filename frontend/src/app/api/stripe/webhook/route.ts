import type Stripe from "stripe";
import { applyCloudEvent } from "@/lib/server/cloud";
import { applyFoundingEvent } from "@/lib/server/founding";
import { applyLegacyReservationEvent } from "@/lib/server/legacy-reservations";
import { stripe } from "@/lib/server/stripe";
import { applyReportUnlockEvent } from "@/lib/server/unlock";

export const runtime = "nodejs";

/**
 * O webhook do Stripe da Pearcrow (um endpoint, com o próprio segredo). Separado pelo metadata:
 * - Pearcrow Cloud (assinatura, US$ 19/mês por conta): checkout.session.completed e customer.subscription.updated/deleted
 *   → public.cloud_apps (lib/server/cloud.ts);
 * - relatório completo do /check (pagamento único): checkout.session.completed → app_checks.unlocked_at
 *   (lib/server/unlock.ts);
 * - Founding Customers (assinatura): checkout.session.completed, customer.subscription.created/updated/deleted,
 *   invoice.paid e invoice.payment_failed → public.founding_subscriptions (lib/server/founding.ts);
 * - registro histórico da reserva de US$ 49 do produto descontinuado (lib/server/legacy-reservations.ts):
 *   só conclusões atrasadas, expirações e reembolsos → public.reservations.
 * Compras de outros produtos da mesma conta são ignoradas.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_FOUNDING_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    if (await applyCloudEvent(event)) return Response.json({ received: true });
    if (await applyReportUnlockEvent(event)) return Response.json({ received: true });
    // a assinatura Founding Customers: se o evento for dela, já foi gravado
    if (await applyFoundingEvent(event)) return Response.json({ received: true });
    if (await applyLegacyReservationEvent(event)) return Response.json({ received: true });
  } catch (error) {
    console.error("stripe webhook failed", event.type, error);
    // 500: o Stripe tenta de novo mais tarde
    return new Response("Webhook handler failed", { status: 500 });
  }
  return Response.json({ ignored: true });
}
