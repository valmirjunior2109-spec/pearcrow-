import type Stripe from "stripe";
import { FOUNDING_CUSTOMERS_PRODUCT } from "@/lib/founding";
import { unlockCheck } from "./checks";
import { FIX_PRODUCT_FLAG, markFixPaid } from "./fix";
import { db, UUID_RE } from "./db";
import { activatePaidMonitor, stopMonitorsForEmail } from "./monitors";
import { captureServer } from "./posthog";
import { applyReportCredit } from "./report-credit";
import { ENDED_STATUSES, hasActiveSubscription } from "./subscription";

/**
 * Os eventos do Stripe do Founding Customers. Antes do lançamento, só a reserva (checkout em modo "setup")
 * → public.founding_commitments. Depois, as assinaturas criadas por scripts/founding-activate.mjs. Os eventos de
 * assinatura viram uma chamada a public.founding_subscription_upsert, que ignora eventos mais antigos que o último status gravado.
 * Devolve true quando o evento era desta assinatura (e foi gravado), false quando é de outro produto.
 */

const idOf = (value: string | { id: string } | null | undefined) => (typeof value === "string" ? value : (value?.id ?? null));

async function upsert(p: Record<string, unknown>) {
  const { error } = await db().rpc("founding_subscription_upsert", { p });
  if (error) throw error;
}

export async function applyFoundingEvent(event: Stripe.Event): Promise<boolean> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.metadata?.product !== FOUNDING_CUSTOMERS_PRODUCT) return false;
      // pré-lançamento: modo "setup" = a reserva (cartão guardado, nada cobrado, sem assinatura)
      if (session.mode === "setup") {
        const email = session.customer_details?.email ?? session.customer_email ?? null;
        const { error } = await db().rpc("founding_commitment_upsert", {
          p: {
            checkout_session_id: session.id,
            customer_id: idOf(session.customer),
            setup_intent_id: idOf(session.setup_intent),
            price_id: session.metadata?.price_id || null,
            email,
            utm_source: session.metadata?.utm_source || null,
            utm_medium: session.metadata?.utm_medium || null,
            utm_campaign: session.metadata?.utm_campaign || null,
            utm_content: session.metadata?.utm_content || null,
          },
        });
        if (error) throw error;
        await captureServer("founding_spot_reserved", email ?? session.id, { utm_source: session.metadata?.utm_source, utm_campaign: session.metadata?.utm_campaign });
        return true;
      }
      // assinaturas (as criadas no lançamento, e qualquer uma feita pelo checkout antigo em modo "subscription")
      if (session.mode !== "subscription") return true;
      const subscriptionId = idOf(session.subscription);
      if (!subscriptionId) return true;
      const email = session.customer_details?.email ?? session.customer_email ?? null;
      await upsert({
        subscription_id: subscriptionId,
        event_created: event.created,
        customer_id: idOf(session.customer),
        checkout_session_id: session.id,
        email,
      });
      // a assinatura aberta pelo relatório do /check: liga o monitor que esperava o pagamento
      const monitorId = session.metadata?.monitor_id;
      if (monitorId) await activatePaidMonitor(monitorId, email);
      // quem assina o Monitor a partir de um relatório leva o relatório completo dele junto
      const checkId = session.metadata?.check_id;
      if (checkId && UUID_RE.test(checkId)) await unlockCheck(checkId, `monitor:${subscriptionId}`);
      // a assinatura aberta pelo "Corrigir no GitHub" do relatório: o pedido de correção fica pago
      const fixJobId = session.metadata?.[FIX_PRODUCT_FLAG];
      if (fixJobId && UUID_RE.test(fixJobId)) await markFixPaid(fixJobId, email, session.id);
      // o relatório pago virou crédito: marca como usado e lança o resto como saldo
      if (session.metadata?.report_credit_pi) await applyReportCredit(session, subscriptionId);
      await captureServer("founding_subscription_started", email ?? subscriptionId, {
        monitor: Boolean(monitorId),
        amount: session.amount_total,
        currency: session.currency,
        utm_source: session.metadata?.utm_source,
        utm_campaign: session.metadata?.utm_campaign,
      });
      return true;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      if (sub.metadata?.product !== FOUNDING_CUSTOMERS_PRODUCT) return false;
      // nesta versão da API o fim do período fica em cada item da assinatura
      const periodEnds = sub.items.data.map((item) => item.current_period_end).filter((n): n is number => typeof n === "number");
      await upsert({
        subscription_id: sub.id,
        event_created: event.created,
        customer_id: idOf(sub.customer),
        price_id: sub.items.data[0]?.price?.id ?? null,
        status: sub.status,
        current_period_end: periodEnds.length ? Math.max(...periodEnds) : null,
        cancel_at_period_end: sub.cancel_at_period_end,
        canceled_at: sub.canceled_at,
      });
      // a assinatura acabou: os monitores do e-mail param (a não ser que o mesmo e-mail tenha outra assinatura valendo)
      if (ENDED_STATUSES.includes(sub.status)) {
        const { data } = await db().from("founding_subscriptions").select("email").eq("stripe_subscription_id", sub.id).maybeSingle();
        const email = data?.email as string | undefined;
        if (email && !(await hasActiveSubscription(email))) await stopMonitorsForEmail(email);
      }
      return true;
    }
    case "invoice.paid":
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const details = invoice.parent?.subscription_details;
      if (details?.metadata?.product !== FOUNDING_CUSTOMERS_PRODUCT) return false;
      const subscriptionId = idOf(details.subscription);
      if (!subscriptionId) return true;
      await upsert({
        subscription_id: subscriptionId,
        event_created: event.created,
        customer_id: idOf(invoice.customer),
        email: invoice.customer_email,
        paid: event.type === "invoice.paid",
        payment_failed: event.type === "invoice.payment_failed",
      });
      return true;
    }
    default:
      return false;
  }
}

/**
 * O limite de vagas do modelo antigo (verificação feita à mão). O Monitor automático não tem limite: só a sequência
 * antiga de e-mails da lista de espera (desligada, sem agendamento) ainda lê este número.
 */
export const LEGACY_FOUNDING_SPOTS = 10;

export interface FoundingSpots {
  limit: number;
  taken: number;
  left: number;
}

/**
 * Quantas das LEGACY_FOUNDING_SPOTS vagas estão ocupadas: assinaturas que estão valendo (active, trialing, past_due ou ainda sem status)
 * mais as reservas do modelo anterior que ainda não viraram assinatura. Canceladas liberam a vaga.
 * null quando o banco não responde: aí o site mostra só o limite, e o checkout não bloqueia ninguém por causa disso.
 */
export async function foundingSpots(): Promise<FoundingSpots | null> {
  try {
    const [subscriptions, reservations] = await Promise.all([
      // status nulo = o checkout acabou de concluir e o evento customer.subscription.* ainda não chegou
      db().from("founding_subscriptions").select("id", { count: "exact", head: true }).or("status.in.(active,trialing,past_due),status.is.null"),
      db().from("founding_commitments").select("id", { count: "exact", head: true }).eq("status", "reserved"),
    ]);
    if (subscriptions.error || reservations.error || typeof subscriptions.count !== "number" || typeof reservations.count !== "number") return null;
    const taken = subscriptions.count + reservations.count;
    return { limit: LEGACY_FOUNDING_SPOTS, taken, left: Math.max(0, LEGACY_FOUNDING_SPOTS - taken) };
  } catch {
    return null;
  }
}
