import { checkForOwner } from "@/lib/server/checks";
import { ConfigError, UUID_RE } from "@/lib/server/db";
import { createFixJob, emailFixLink, fixUrl } from "@/lib/server/fix";
import { fixAgentConfigured } from "@/lib/server/fix-agent";
import { githubConfigured } from "@/lib/server/github";
import { EMAIL_RE, errorJson, json } from "@/lib/server/request";
import { createSubscriptionCheckout, hasActiveSubscription } from "@/lib/server/subscription";
import { cleanUtm, crossSite, readJson } from "@/lib/server/waitlist";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

/** O "Corrigir no GitHub" só aparece quando tudo o que ele precisa está configurado (GET → { available }). */
export async function GET() {
  return json({ available: fixAgentConfigured() && (await githubConfigured()) });
}

/**
 * POST { checkId, token, email?, locale?, utm? } → pedir a correção automática dos problemas de um relatório.
 * Só do navegador que criou o teste (token = o de apagar o relatório).
 *   → { status: "emailed" }: o e-mail já assina; o link para continuar vai por e-mail (prova que a pessoa é dona dele).
 *   → { status: "payment_required", url }: o Stripe Checkout da assinatura; a volta cai em /fix/<id>.
 */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  if (!fixAgentConfigured() || !(await githubConfigured())) return errorJson("Fixing on GitHub isn't available yet.", 503, "NOT_CONFIGURED");
  const body = await readJson(request, 2048);
  if (!body) return errorJson("Send a JSON body.", 400, "BAD_REQUEST");
  const checkId = typeof body.checkId === "string" && UUID_RE.test(body.checkId) ? body.checkId : null;
  const token = typeof body.token === "string" ? body.token : "";
  if (!checkId || !token) return errorJson("You can only fix an app from the browser that ran its check.", 403, "FORBIDDEN");
  const email = typeof body.email === "string" && EMAIL_RE.test(body.email.trim()) ? body.email.trim().toLowerCase() : null;
  const locale = body.locale === "pt" ? "pt" : "en";

  try {
    const check = await checkForOwner(checkId, token);
    if (!check) return errorJson("You can only fix an app from the browser that ran its check.", 403, "FORBIDDEN");
    const host = (() => {
      try {
        return new URL(check.url).host;
      } catch {
        return check.url;
      }
    })();

    if (email && (await hasActiveSubscription(email))) {
      const job = await createFixJob({ checkId, locale, email });
      const emailed = await emailFixLink({ id: job.id, email, locale }, job.key, host);
      if (!emailed) return errorJson("We couldn't send the email. Please try again.", 502, "EMAIL_FAILED");
      return json({ status: "emailed" }, 201);
    }

    const job = await createFixJob({ checkId, locale });
    const back = fixUrl(job.id, job.key, locale);
    const url = await createSubscriptionCheckout({
      email: email ?? undefined,
      locale,
      utm: cleanUtm(body.utm),
      checkId,
      fixJobId: job.id,
      successUrl: `${back}&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${SITE_URL}${locale === "pt" ? "/pt" : ""}/check/${checkId}`,
    });
    return json({ status: "payment_required", url }, 201);
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("Fixing on GitHub isn't available yet.", 503, "NOT_CONFIGURED");
    console.error("fix create failed (has supabase/migrations/20261219100000_fix_jobs.sql run?)", error);
    return errorJson("We couldn't start the fix. Please try again.", 500, "FIX_ERROR");
  }
}
