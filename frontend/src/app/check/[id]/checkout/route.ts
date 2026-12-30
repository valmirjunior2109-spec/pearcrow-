import { REPORT_FREE } from "@/lib/founding";
import { getCheck } from "@/lib/server/checks";
import { ConfigError, UUID_RE } from "@/lib/server/db";
import { createUnlockCheckout } from "@/lib/server/unlock";
import { cleanUtm } from "@/lib/server/waitlist";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

/**
 * GET /check/<id>/checkout → 303 para o Stripe Checkout do relatório completo desse teste (em dólar, ou em reais com ?l=pt;
 * o mesmo do botão do relatório). Um link fixo para mandar por e-mail ou DM: quem clica cai direto no pagamento.
 * utm_* seguem para o metadata do Checkout. Relatório grátis (REPORT_FREE) ou já liberado, teste ainda rodando ou falha do Checkout: manda
 * para o próprio relatório, onde o botão tenta de novo.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const query = new URL(request.url).searchParams;
  const locale = query.get("l") === "pt" ? "pt" : "en";
  if (!UUID_RE.test(id)) return Response.redirect(`${SITE_URL}${locale === "pt" ? "/pt" : ""}/check`, 303);
  const reportUrl = `${SITE_URL}${locale === "pt" ? "/pt" : ""}/check/${id}`;

  try {
    const report = await getCheck(id);
    if (REPORT_FREE || !report || report.unlocked || report.status !== "done" || !report.result) return Response.redirect(reportUrl, 303);
    const url = await createUnlockCheckout({ checkId: id, appHost: new URL(report.result.finalUrl).host, locale, utm: cleanUtm(Object.fromEntries(query)) });
    return Response.redirect(url, 303);
  } catch (error) {
    if (!(error instanceof ConfigError)) console.error("report unlock checkout link failed", error);
    return Response.redirect(reportUrl, 303);
  }
}
