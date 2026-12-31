import { ConfigError } from "@/lib/server/db";
import { EMAIL_RE, errorJson, json } from "@/lib/server/request";
import { createSubscriptionCheckout } from "@/lib/server/subscription";
import { cleanUtm, crossSite, readJson } from "@/lib/server/waitlist";
import { FOUNDING_PATH } from "@/lib/founding";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

/**
 * POST { email?, utm?, locale? } → { url } do Stripe Checkout da assinatura Pearcrow Monitor (US$ 19/mês).
 *
 * Desde dezembro de 2026 a assinatura é 100% automática: o monitor diário do app (ligado pelo relatório do /check com
 * o mesmo e-mail), sem verificação manual e sem limite de vagas. Quem grava a assinatura é o webhook
 * (/api/stripe/webhook → founding_subscriptions). O relatório do /check abre o mesmo Checkout já com o monitor
 * (POST /api/monitors), e aí o webhook liga o monitor sozinho.
 */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const body = (await readJson(request)) ?? {};
  const email = typeof body.email === "string" && EMAIL_RE.test(body.email.trim()) ? body.email.trim().toLowerCase() : undefined;
  const locale = body.locale === "pt" ? "pt" : "en";

  try {
    const url = await createSubscriptionCheckout({ email, locale, utm: cleanUtm(body.utm), cancelUrl: `${SITE_URL}${locale === "pt" ? "/pt" : ""}${FOUNDING_PATH}` });
    return json({ url });
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("Checkout isn't configured yet.", 503, "NOT_CONFIGURED");
    console.error("subscription checkout failed", error);
    // só o tipo, o código e o campo do erro do Stripe (nunca a mensagem, que pode trazer ids)
    const e = error as { type?: unknown; code?: unknown; param?: unknown };
    const detail =
      typeof e?.type === "string" && e.type.startsWith("Stripe")
        ? { type: e.type, code: typeof e.code === "string" ? e.code : undefined, param: typeof e.param === "string" ? e.param : undefined }
        : undefined;
    return json({ error: { message: "Checkout is unavailable right now. Please try again in a moment.", code: "CHECKOUT_ERROR", stripe: detail } }, 502);
  }
}
