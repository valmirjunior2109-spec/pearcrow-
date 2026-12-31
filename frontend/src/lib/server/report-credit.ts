import type Stripe from "stripe";
import { REPORT_UNLOCK_PRICES, REPORT_UNLOCK_PRODUCT } from "@/lib/check/unlock";
import { db } from "./db";
import { stripe } from "./stripe";

/**
 * Crédito do relatório pago (dezembro de 2026): quem comprou o relatório completo e assina o plano em até
 * REPORT_CREDIT_DAYS dias leva o valor do relatório (lib/check/price.ts) como crédito. Assim o relatório é a porta de entrada do
 * plano, não um concorrente dele.
 *
 * Como o crédito entra (o plano é em dólar, então o crédito também, mesmo para quem pagou em reais):
 *   1. no Checkout da assinatura, um cupom "once" zera a primeira mensalidade (até o valor do relatório);
 *   2. no webhook, o que sobrar (se o relatório custar mais que a mensalidade) vira saldo do cliente no Stripe e abate a próxima fatura.
 * Cada pagamento de relatório dá crédito uma vez só: o PaymentIntent do relatório recebe credited_subscription.
 * Relatório reembolsado não dá crédito.
 */
export const REPORT_CREDIT_DAYS = 14;
export const REPORT_CREDIT_CENTS = REPORT_UNLOCK_PRICES.en.amount;
const META_KEY = "credited_subscription";

export interface ReportCredit {
  paymentIntentId: string;
  /** centavos de dólar que viram cupom na primeira mensalidade */
  couponCents: number;
  /** centavos de dólar que viram saldo depois */
  balanceCents: number;
}

/** O crédito que esse relatório ainda dá, ou null (não foi pago pelo Stripe, passou do prazo, reembolsado ou já usado). */
export async function reportCreditFor(checkId: string, monthlyCents: number): Promise<ReportCredit | null> {
  const { data, error } = await db().from("app_checks").select("unlocked_at,unlock_session_id").eq("id", checkId).maybeSingle();
  if (error) throw error;
  const sessionId = data?.unlock_session_id as string | undefined;
  const unlockedAt = data?.unlocked_at ? new Date(data.unlocked_at as string).getTime() : 0;
  // só o relatório pago no Checkout (não o liberado pela assinatura ou por um reteste)
  if (!sessionId?.startsWith("cs_") || !unlockedAt) return null;
  if (Date.now() - unlockedAt > REPORT_CREDIT_DAYS * 86_400_000) return null;

  const session = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["payment_intent.latest_charge"] });
  if (session.metadata?.product !== REPORT_UNLOCK_PRODUCT || session.payment_status !== "paid") return null;
  const pi = session.payment_intent as Stripe.PaymentIntent | null;
  if (!pi || pi.metadata?.[META_KEY]) return null;
  const charge = pi.latest_charge as Stripe.Charge | null;
  if (!charge || charge.refunded || charge.amount_refunded > 0 || charge.disputed) return null;

  const couponCents = Math.min(REPORT_CREDIT_CENTS, monthlyCents);
  return { paymentIntentId: pi.id, couponCents, balanceCents: REPORT_CREDIT_CENTS - couponCents };
}

/** O cupom de uso único que zera a primeira mensalidade (criado uma vez por valor, com id fixo). */
export async function reportCreditCoupon(cents: number): Promise<string> {
  const id = `pearcrow_report_credit_${cents}`;
  try {
    return (await stripe().coupons.retrieve(id)).id;
  } catch {
    const c = await stripe().coupons.create({ id, amount_off: cents, currency: "usd", duration: "once", name: "Report credit", metadata: { product: REPORT_UNLOCK_PRODUCT } });
    return c.id;
  }
}

/** Chamado pelo webhook quando a assinatura conclui: marca o relatório como usado e lança o resto como saldo. */
export async function applyReportCredit(session: Stripe.Checkout.Session, subscriptionId: string): Promise<void> {
  const piId = session.metadata?.report_credit_pi;
  const customer = typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (!piId || !customer) return;
  const pi = await stripe().paymentIntents.retrieve(piId);
  if (pi.metadata?.[META_KEY]) return; // o Stripe pode mandar o mesmo evento de novo
  await stripe().paymentIntents.update(piId, { metadata: { [META_KEY]: subscriptionId } });
  const rest = Number(session.metadata?.report_credit_balance ?? 0);
  if (rest > 0) {
    await stripe().customers.createBalanceTransaction(
      customer,
      { amount: -rest, currency: "usd", description: "Pearcrow report credit (rest)", metadata: { report_payment_intent: piId, subscription: subscriptionId } },
      { idempotencyKey: `report-credit-${piId}` },
    );
  }
}
