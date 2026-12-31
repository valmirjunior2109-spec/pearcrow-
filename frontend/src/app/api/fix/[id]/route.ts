import { ConfigError, UUID_RE } from "@/lib/server/db";
import { advanceFix, claimWithSubscription, confirmFixCheckout, fixJobForKey, fixView, getFixJob } from "@/lib/server/fix";
import { errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";

/**
 * GET /api/fix/<id>?k=<chave>[&session_id=<cs_...>] → o estado do pedido de correção (FixView).
 * Cada chamada também anda um passo: confirma o pagamento na volta do Checkout, e com o agente trabalhando
 * vê se terminou, abre o PR, espera os checks e faz o merge.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  if (!UUID_RE.test(id)) return errorJson("Not found.", 404, "NOT_FOUND");
  try {
    let job = await fixJobForKey(id, url.searchParams.get("k"));
    if (!job) return errorJson("Not found.", 404, "NOT_FOUND");
    if (!job.paid_at) {
      const sessionId = url.searchParams.get("session_id");
      if (sessionId) await confirmFixCheckout(job, sessionId);
      else await claimWithSubscription(job);
      job = (await getFixJob(id))!;
    }
    try {
      job = await advanceFix(job);
    } catch (error) {
      // um passo que falhou (GitHub ou a API fora do ar) não derruba a página: o próximo tenta de novo
      console.error("fix advance failed", id, error);
    }
    return json(await fixView(job), 200, { "cache-control": "no-store" });
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("Fixing on GitHub isn't available yet.", 503, "NOT_CONFIGURED");
    console.error("fix view failed", id, error);
    return errorJson("Something went wrong. Please reload.", 500, "FIX_ERROR");
  }
}
