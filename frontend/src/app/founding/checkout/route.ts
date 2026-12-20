import { FOUNDING_PATH } from "@/lib/founding";
import { ConfigError } from "@/lib/server/db";
import { createSubscriptionCheckout } from "@/lib/server/subscription";
import { cleanUtm } from "@/lib/server/waitlist";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

/**
 * GET /founding/checkout → 303 para o Stripe Checkout da assinatura (o mesmo do botão da página /founding).
 * Um link fixo para colar em post, DM ou bio: quem clica cai direto no pagamento.
 * ?l=pt abre em português e volta para /pt/founding se desistir; utm_* seguem para o metadata do Checkout.
 * Se o Checkout falhar, manda para a página /founding, onde o botão tenta de novo.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const locale = params.get("l") === "pt" ? "pt" : "en";
  const foundingUrl = `${SITE_URL}${locale === "pt" ? "/pt" : ""}${FOUNDING_PATH}`;

  try {
    const url = await createSubscriptionCheckout({ locale, utm: cleanUtm(Object.fromEntries(params)), cancelUrl: foundingUrl });
    return Response.redirect(url, 303);
  } catch (error) {
    if (!(error instanceof ConfigError)) console.error("founding checkout link failed", error);
    return Response.redirect(foundingUrl, 303);
  }
}
