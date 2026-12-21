import type Stripe from "stripe";
import { FOUNDING_CUSTOMERS_PRODUCT, PAYMENT_SUCCESS_PATH, formatFoundingPrice } from "@/lib/founding";
import type { Locale } from "@/lib/i18n";
import type { Utm } from "@/lib/waitlist";
import { SITE_URL } from "@/lib/site";
import { db } from "./db";
import { foundingCustomersPriceId, stripe } from "./stripe";
import { reportCreditCoupon, reportCreditFor } from "./report-credit";

/**
 * A assinatura paga da Pearcrow: o Pearcrow Monitor, US$ 19/mês (dezembro de 2026). Tudo automático: o
 * Checkout cobra, o webhook liga os monitores e o portal do Stripe cancela. O metadata continua
 * "founding_customers" (FOUNDING_CUSTOMERS_PRODUCT) para o webhook e a tabela founding_subscriptions seguirem iguais.
 */

/** Status do Stripe que mantêm o monitor ligado. past_due ainda tenta cobrar: o monitor segue até virar unpaid/canceled. */
const LIVE_STATUSES = ["active", "trialing", "past_due"];
/** Status em que a assinatura acabou: os monitores desse e-mail param. */
export const ENDED_STATUSES = ["canceled", "unpaid", "incomplete_expired"];

/**
 * O e-mail como padrão de ILIKE que só casa com ele mesmo (sem diferença de maiúsculas): `_` e `%` são válidos num
 * e-mail, mas no ILIKE são curingas, e "v_ctim@x.com" casaria com "victim@x.com".
 */
export function emailPattern(email: string): string {
  return email.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** true quando o e-mail tem uma assinatura valendo (ou que acabou de concluir e ainda não recebeu o status). */
export async function hasActiveSubscription(email: string): Promise<boolean> {
  const { data, error } = await db()
    .from("founding_subscriptions")
    .select("status")
    .ilike("email", emailPattern(email))
    .or(`status.in.(${LIVE_STATUSES.join(",")}),status.is.null`)
    .limit(1);
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

/** Os primeiros dias de plano antes das correções com IA liberarem (evita assinar, pegar o PR e cancelar). */
export const FIX_UNLOCK_DAYS = 30;

/**
 * Quando as correções com IA liberam para esse e-mail: a assinatura viva mais antiga precisa ter FIX_UNLOCK_DAYS dias
 * E a segunda cobrança paga (last_paid_at bem depois do começo), então assinar e cancelar no mesmo mês não libera.
 * { ok: true } liberado; { ok: false, availableAt } ainda não (null = sem assinatura viva).
 */
export async function fixAccess(email: string): Promise<{ ok: boolean; availableAt: Date | null }> {
  const { data, error } = await db()
    .from("founding_subscriptions")
    .select("status,created_at,last_paid_at,cancel_at_period_end")
    .ilike("email", emailPattern(email))
    .in("status", LIVE_STATUSES)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const day = 86_400_000;
  let soonest: Date | null = null;
  for (const row of data ?? []) {
    const start = new Date(row.created_at as string).getTime();
    const unlock = start + FIX_UNLOCK_DAYS * day;
    const paidAgain = row.last_paid_at ? new Date(row.last_paid_at as string).getTime() >= start + 25 * day : false;
    if (row.status === "active" && Date.now() >= unlock && paidAgain && !row.cancel_at_period_end) return { ok: true, availableAt: null };
    if (!soonest || unlock < soonest.getTime()) soonest = new Date(Math.max(unlock, Date.now()));
  }
  return { ok: false, availableAt: soonest };
}

/**
 * Abre o Stripe Checkout da assinatura. Com monitorId, o webhook liga esse monitor assim que o pagamento conclui
 * (o e-mail do Checkout fica travado no e-mail do monitor). Sem monitorId, a pessoa liga o monitor depois, pelo
 * relatório do /check, com o mesmo e-mail.
 */
export async function createSubscriptionCheckout(input: { email?: string; locale: Locale; utm?: Utm; monitorId?: string; checkId?: string; fixJobId?: string; successUrl?: string; cancelUrl: string }): Promise<string> {
  const priceId = foundingCustomersPriceId();
  const price = await stripe().prices.retrieve(priceId);
  if (price.type !== "recurring" || !price.active || !price.recurring || price.unit_amount === null) throw new Error(`price ${priceId} is not an active recurring price`);
  const pt = input.locale === "pt";
  const { amount, per } = formatFoundingPrice({ amount: price.unit_amount, currency: price.currency, interval: price.recurring.interval, intervalCount: price.recurring.interval_count }, input.locale);

  // quem comprou o relatório completo há pouco leva o valor dele como crédito (lib/server/report-credit.ts)
  const credit = input.checkId && price.currency === "usd" ? await reportCreditFor(input.checkId, price.unit_amount) : null;
  const creditMeta: Record<string, string> = credit ? { report_credit_pi: credit.paymentIntentId, report_credit_balance: String(credit.balanceCents) } : {};
  const creditNote = credit ? (pt ? " O valor do seu relatório entra como crédito: a primeira mensalidade sai de graça e o resto abate a próxima." : " Your report payment counts as credit: your first month is free and the rest comes off the next one.") : "";
  const metadata: Stripe.MetadataParam = { product: FOUNDING_CUSTOMERS_PRODUCT, price_id: priceId, ...(input.monitorId ? { monitor_id: input.monitorId } : {}), ...(input.checkId ? { check_id: input.checkId } : {}), ...(input.fixJobId ? { fix_job_id: input.fixJobId } : {}), ...creditMeta, ...(input.utm ?? {}) };
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    customer_email: input.email,
    metadata,
    subscription_data: { metadata, description: "Pearcrow Pro: AI fixes merged on your GitHub, plus a daily automated check of your app" },
    ui_mode: "hosted_page",
    billing_address_collection: "auto",
    phone_number_collection: { enabled: false },
    automatic_tax: { enabled: false },
    // o Stripe não aceita discounts junto com allow_promotion_codes
    ...(credit ? { discounts: [{ coupon: await reportCreditCoupon(credit.couponCents) }] } : { allow_promotion_codes: false }),
    payment_method_collection: "always",
    submit_type: "auto",
    origin_context: "web",
    custom_text: {
      submit: {
        message: input.fixJobId
          ? pt
            ? `Pearcrow Pro: ${amount}${per}. Depois do pagamento você conecta o GitHub e a Pearcrow corrige o código, abre o PR e faz o merge quando os checks passarem (liberado depois dos seus primeiros 30 dias no plano).${creditNote} Cancele quando quiser, sozinho, em pearcrow.com/billing.`
            : `Pearcrow Pro: ${amount}${per}. After paying you connect GitHub and Pearcrow fixes the code, opens a pull request and merges it when your checks pass (unlocked after your first 30 days on the plan).${creditNote} Cancel anytime yourself at pearcrow.com/billing.`
          : pt
          ? `Pearcrow Monitor: ${amount}${per}. ${input.monitorId ? "O monitor liga assim que o pagamento concluir." : "Depois, ligue o monitor no relatório do teste grátis, com este e-mail."}${creditNote} Cancele quando quiser, sozinho, em pearcrow.com/billing.`
          : `Pearcrow Monitor: ${amount}${per}. ${input.monitorId ? "Your monitor turns on as soon as the payment goes through." : "Then turn on the monitor from your free check's report, with this email."}${creditNote} Cancel anytime yourself at pearcrow.com/billing.`,
      },
    },
    success_url: input.successUrl ?? `${SITE_URL}${PAYMENT_SUCCESS_PATH}?session_id={CHECKOUT_SESSION_ID}${pt ? "&l=pt" : ""}`,
    cancel_url: input.cancelUrl,
  });
  if (!session.url) throw new Error("checkout session without url");
  return session.url;
}

/**
 * O link do portal do Stripe (cancelar, trocar cartão, ver faturas) para o cliente desse e-mail, ou null se o e-mail
 * não tem assinatura. Cria a configuração do portal na primeira vez (a conta ainda não tinha uma).
 */
export async function billingPortalUrl(email: string, returnUrl: string): Promise<string | null> {
  const { data, error } = await db().from("founding_subscriptions").select("stripe_customer_id").ilike("email", emailPattern(email)).not("stripe_customer_id", "is", null).order("created_at", { ascending: false }).limit(1);
  if (error) throw error;
  const customer = data?.[0]?.stripe_customer_id as string | undefined;
  if (!customer) return null;
  const configuration = await portalConfiguration();
  const session = await stripe().billingPortal.sessions.create({ customer, return_url: returnUrl, configuration });
  return session.url;
}

let configurationId: string | null = null;

async function portalConfiguration(): Promise<string> {
  if (configurationId) return configurationId;
  const existing = await stripe().billingPortal.configurations.list({ active: true, limit: 10 });
  const ours = existing.data.find((c) => c.metadata?.product === FOUNDING_CUSTOMERS_PRODUCT) ?? existing.data.find((c) => c.is_default);
  if (ours) return (configurationId = ours.id);
  const created = await stripe().billingPortal.configurations.create({
    name: "Pearcrow Monitor",
    metadata: { product: FOUNDING_CUSTOMERS_PRODUCT },
    business_profile: { headline: "Pearcrow Monitor", privacy_policy_url: `${SITE_URL}/privacy`, terms_of_service_url: `${SITE_URL}/terms` },
    default_return_url: SITE_URL,
    features: {
      subscription_cancel: { enabled: true, mode: "at_period_end", cancellation_reason: { enabled: true, options: ["too_expensive", "missing_features", "unused", "low_quality", "switched_service", "other"] } },
      payment_method_update: { enabled: true },
      invoice_history: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ["name"] },
    },
  });
  return (configurationId = created.id);
}
