import { REPORT_FREE } from "@/lib/founding";
import { getCheck } from "@/lib/server/checks";
import { ConfigError, UUID_RE } from "@/lib/server/db";
import { errorJson, json } from "@/lib/server/request";
import { createUnlockCheckout } from "@/lib/server/unlock";
import { cleanUtm, crossSite, readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";

/**
 * POST { locale?, utm? } → { url } (o Stripe Checkout do relatório completo, pagamento único)
 *   → { status: "unlocked" } quando o relatório já está liberado.
 * Qualquer pessoa com o link pode pagar (o link do relatório já é o que dá acesso a ele).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  if (!UUID_RE.test(id)) return errorJson("Check not found.", 404, "NOT_FOUND");
  const body = await readJson(request, 2048);
  const locale = body?.locale === "pt" ? "pt" : "en";
  try {
    const report = await getCheck(id);
    if (!report || report.status !== "done" || !report.result) return errorJson("Check not found.", 404, "NOT_FOUND");
    if (REPORT_FREE || report.unlocked) return json({ status: "unlocked" });
    const url = await createUnlockCheckout({ checkId: id, appHost: new URL(report.result.finalUrl).host, locale, utm: cleanUtm(body?.utm) });
    return json({ url }, 201);
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("Payments aren't available right now.", 503, "NOT_CONFIGURED");
    console.error("report unlock checkout failed", error);
    return errorJson("We couldn't open the payment. Please try again.", 500, "UNLOCK_ERROR");
  }
}
