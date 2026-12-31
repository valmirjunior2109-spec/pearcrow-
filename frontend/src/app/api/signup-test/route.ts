import { runSignupTest } from "@/lib/check/signup";
import { assertPublicHost, InvalidUrlError, normalizeAppUrl } from "@/lib/check/url";
import { overGlobalLimit } from "@/lib/server/checks";
import { ConfigError } from "@/lib/server/db";
import { clientIp, errorJson, hashIp, json } from "@/lib/server/request";
import { hasVerification, metaTag } from "@/lib/server/signup-verify";
import { crossSite, readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";
// o teste roda dentro da resposta: abrir, preencher, enviar e esperar o app cabe em ~45 s
export const maxDuration = 60;

const DEADLINE_MS = Number(process.env.SIGNUP_TEST_DEADLINE_MS) || 45000;
/** Testes por IP por hora. Na memória da instância: um freio, não uma garantia (a prova de dono é a garantia). */
const PER_IP_PER_HOUR = 6;
const recent = new Map<string, number[]>();

function overIpLimit(ipHash: string): boolean {
  const now = Date.now();
  const times = (recent.get(ipHash) ?? []).filter((t) => now - t < 3600_000);
  if (times.length >= PER_IP_PER_HOUR) return true;
  times.push(now);
  recent.set(ipHash, times);
  return false;
}

/**
 * O teste de cadastro, em dois passos:
 *   POST { action: "token", url } → { host, metaTag }: a meta tag que o dono coloca na página inicial.
 *   POST { action: "run", url, signupUrl? } → SignupResult, só se a meta tag estiver no ar.
 * Erros: 400, 403 (NOT_VERIFIED ou FORBIDDEN), 429, 503, 500.
 */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const body = await readJson(request, 4096);
  if (!body) return errorJson("Send a JSON body with your app's URL.", 400, "BAD_REQUEST");

  try {
    const url = normalizeAppUrl(body.url);
    await assertPublicHost(url);

    if (body.action === "token") return json({ host: url.hostname, metaTag: metaTag(url.hostname) });
    if (body.action !== "run") return errorJson("Unknown action.", 400, "BAD_REQUEST");

    let signupUrl: URL | undefined;
    if (typeof body.signupUrl === "string" && body.signupUrl.trim()) {
      signupUrl = normalizeAppUrl(body.signupUrl);
      if (signupUrl.hostname !== url.hostname) return errorJson("The sign-up page must be on the same domain as your app.", 400, "INVALID_URL");
    }

    if (!(await hasVerification(url))) {
      return errorJson(`We didn't find the verification tag on ${url.hostname}. Add it to your home page, deploy, and try again.`, 403, "NOT_VERIFIED");
    }
    if (overIpLimit(hashIp(clientIp(request)))) return errorJson(`You can run up to ${PER_IP_PER_HOUR} sign-up tests per hour. Please try again later.`, 429, "RATE_LIMITED");
    if (await overGlobalLimit()) return errorJson("Lots of people are testing their apps right now. Please try again in a few minutes.", 429, "BUSY");

    const result = await runSignupTest(url, { deadlineMs: DEADLINE_MS, signupUrl });
    return json(result);
  } catch (error) {
    if (error instanceof InvalidUrlError) return errorJson(error.message, 400, "INVALID_URL");
    if (error instanceof ConfigError) return errorJson("Sign-up tests aren't available right now. Please try again later.", 503, "NOT_CONFIGURED");
    console.error("signup test failed", error);
    return errorJson("We couldn't run the sign-up test. Please try again.", 500, "SIGNUP_TEST_ERROR");
  }
}
