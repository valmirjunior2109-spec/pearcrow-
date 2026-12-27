import type Stripe from "stripe";
import { REPORT_UNLOCK_PRODUCT, reportUnlockPrice, UNLOCK_PARAM } from "@/lib/check/unlock";
import type { PaymentState } from "@/lib/check/types";
import type { Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import type { Utm } from "@/lib/waitlist";
import { unlockCheck } from "./checks";
import { captureServer } from "./posthog";
import { sendReportEmail } from "./report-email";
import { stripe } from "./stripe";

/**
 * O relatório completo pago (preço em lib/check/price.ts; pagamento único pelo Stripe Checkout). Sem preço criado à mão no Stripe:
 * o item vai no próprio Checkout (price_data). O relatório libera por dois caminhos, o que chegar primeiro:
 * a volta do Checkout (?unlock=<sessão>, conferida aqui no Stripe) e o webhook checkout.session.completed.
 */

const reportPath = (checkId: string, locale: Locale) => `${locale === "pt" ? "/pt" : ""}/check/${checkId}`;

export async function createUnlockCheckout(input: { checkId: string; appHost: string; locale: Locale; utm?: Utm }): Promise<string> {
  const pt = input.locale === "pt";
  const price = reportUnlockPrice(input.locale);
  const metadata: Stripe.MetadataParam = { product: REPORT_UNLOCK_PRODUCT, check_id: input.checkId, app_host: input.appHost.slice(0, 200), locale: input.locale, ...(input.utm ?? {}) };
  const back = `${SITE_URL}${reportPath(input.checkId, input.locale)}`;
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: price.currency,
          unit_amount: price.amount,
          product_data: {
            name: pt ? "Relatório completo do Pearcrow Check" : "Pearcrow Check full report",
            description: pt
              ? `Todos os problemas de ${input.appHost}, com evidência, passos para reproduzir e o prompt para o seu agente. Inclui o reteste para confirmar as correções.`
              : `Every problem found on ${input.appHost}, with evidence, steps to reproduce and the prompt for your coding agent. Includes re-checks to confirm your fixes.`,
          },
        },
      },
    ],
    metadata,
    payment_intent_data: { metadata, description: `Pearcrow Check full report (${input.checkId})` },
    ui_mode: "hosted_page",
    billing_address_collection: "auto",
    phone_number_collection: { enabled: false },
    automatic_tax: { enabled: false },
    allow_promotion_codes: false,
    submit_type: "auto",
    origin_context: "web",
    // em dólar, o Stripe converte para a moeda local de quem paga (quando a moeda é suportada); em reais não precisa
    adaptive_pricing: { enabled: !pt },
    custom_text: {
      submit: {
        message: pt
          ? `Pagamento único de ${price.label}, sem assinatura. O relatório completo abre assim que o pagamento concluir. Reembolsável a pedido em até 14 dias.`
          : `One-time payment of ${price.label}, no subscription. Your full report opens as soon as the payment goes through. Refundable on request within 14 days.`,
      },
    },
    success_url: `${back}?${UNLOCK_PARAM}={CHECKOUT_SESSION_ID}`,
    cancel_url: back,
  });
  if (!session.url) throw new Error("checkout session without url");
  return session.url;
}

/** O pagamento desta sessão liberou este relatório? (só pagamentos concluídos, do nosso produto, deste teste). */
function paidFor(session: Stripe.Checkout.Session, checkId: string): boolean {
  return session.mode === "payment" && session.payment_status === "paid" && session.metadata?.product === REPORT_UNLOCK_PRODUCT && session.metadata?.check_id === checkId;
}

/** Um boleto que não foi pago nesse prazo já venceu: o relatório volta a oferecer o pagamento. */
const PENDING_DAYS = 10;

/** Em que pé está o pagamento desta sessão para este relatório. null: não é um pagamento dele, ou foi abandonado. */
export function paymentState(session: Stripe.Checkout.Session, checkId: string, now = Date.now()): "paid" | "processing" | null {
  if (paidFor(session, checkId)) return "paid";
  const ours = session.mode === "payment" && session.metadata?.product === REPORT_UNLOCK_PRODUCT && session.metadata?.check_id === checkId;
  const recent = now - session.created * 1000 < PENDING_DAYS * 86_400_000;
  return ours && recent && session.status === "complete" && session.payment_status === "unpaid" ? "processing" : null;
}

/**
 * A volta do Checkout: confere a sessão no Stripe e libera o relatório. Uma falha passageira (do Stripe ou do banco) volta
 * como "checking", nunca como "não pagou": quem acabou de pagar não pode ver o botão de pagar de novo.
 */
export async function confirmUnlockSession(checkId: string, sessionId: string): Promise<PaymentState | null> {
  if (!/^cs_[A-Za-z0-9_]{10,250}$/.test(sessionId)) return null;
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe().checkout.sessions.retrieve(sessionId);
  } catch (error) {
    // a sessão não existe: não há pagamento para esperar
    if ((error as { statusCode?: number }).statusCode === 404) return null;
    console.error("report unlock check failed", error instanceof Error ? error.message : error);
    return "checking";
  }
  const state = paymentState(session, checkId);
  if (state !== "paid") return state;
  try {
    await unlockCheck(checkId, session.id);
  } catch (error) {
    console.error("report unlock save failed", error);
    return "checking";
  }
  await sendReportEmail(session, checkId);
  return "paid";
}

/** O webhook: checkout.session.completed (e o pagamento assíncrono que concluir depois) do relatório completo. */
export async function applyReportUnlockEvent(event: Stripe.Event): Promise<boolean> {
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") return false;
  const session = event.data.object as Stripe.Checkout.Session;
  if (session.metadata?.product !== REPORT_UNLOCK_PRODUCT) return false;
  const checkId = session.metadata.check_id;
  if (!checkId || !paidFor(session, checkId)) return true;
  await unlockCheck(checkId, session.id);
  await sendReportEmail(session, checkId);
  await captureServer("report_unlocked", session.customer_details?.email ?? session.id, {
    amount: session.amount_total,
    currency: session.currency,
    utm_source: session.metadata.utm_source,
    utm_campaign: session.metadata.utm_campaign,
  });
  return true;
}
