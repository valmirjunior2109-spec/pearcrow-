import { after } from "next/server";
import type { Credentials } from "@/lib/check/login";
import { assertPublicHost, InvalidUrlError, normalizeAppUrl } from "@/lib/check/url";
import { CHECK_LIMIT_PER_HOUR } from "@/lib/check/types";
import { countRecentChecks, createCheck, overGlobalLimit, runQueuedCheck } from "@/lib/server/checks";
import { ConfigError } from "@/lib/server/db";
import { clientIp, EMAIL_RE, errorJson, hashIp, json } from "@/lib/server/request";
import { cleanConversionPath, cleanFirstTouch, cleanRef, cleanUtm, crossSite, readJson, referrerHost } from "@/lib/server/waitlist";
import { addWaitlistContext, contextToken } from "@/lib/server/waitlist-context";
import { joinWaitlist, type JoinResult } from "@/lib/server/waitlist-join";
import { WAITLIST_OPEN } from "@/lib/waitlist";
import { linkCheck, sendWelcome } from "@/lib/server/nurture";

export const runtime = "nodejs";
// o teste roda depois da resposta (after), dentro do mesmo limite da função
export const maxDuration = 300;

function testAccount(raw: unknown): Credentials | undefined {
  const { user, password } = (raw ?? {}) as { user?: unknown; password?: unknown };
  if (typeof user !== "string" || typeof password !== "string") return undefined;
  if (!user.trim() || !password || user.length > 254 || password.length > 200) return undefined;
  return { user: user.trim(), password };
}

/**
 * POST { url, email?, utm?, referrer?, ref?, firstTouch?, conversionPath? } → { id, url, deleteToken, waitlist }.
 * allowed: true = o formulário avisou que o teste é só para apps próprios ou autorizados (libera a busca por /.env e /.git).
 * O e-mail é opcional (desde dezembro de 2026, para tirar atrito do teste grátis): com e-mail, a pessoa entra na
 * lista de espera (form "check", com a URL testada) antes do teste começar; sem e-mail, waitlist volta null e o
 * relatório oferece a lista depois. Valida a URL (só endereços públicos), aplica os limites e começa o teste.
 */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const body = await readJson(request, 8192);
  if (!body) return errorJson("Send a JSON body with your app's URL.", 400, "BAD_REQUEST");

  // a lista de espera fechou (lib/waitlist.ts): o e-mail que um formulário antigo ainda mande é ignorado
  const email = WAITLIST_OPEN && typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email && (email.length > 254 || !EMAIL_RE.test(email))) return errorJson("Enter a valid email address, like you@company.com.", 400, "INVALID_EMAIL");

  try {
    const url = normalizeAppUrl(body.url);
    // a conta de teste do app (opcional): passa daqui para o teste pela memória, sem banco e sem log
    const account = body.allowed === true ? testAccount(body.login) : undefined;
    if (account && url.protocol !== "https:") return errorJson("To test the area behind the login, use the https:// address of your app.", 400, "LOGIN_HTTPS");
    await assertPublicHost(url);

    const ipHash = hashIp(clientIp(request));
    if ((await countRecentChecks(ipHash)) >= CHECK_LIMIT_PER_HOUR) {
      return errorJson(`You can run up to ${CHECK_LIMIT_PER_HOUR} free checks per hour. Please try again later.`, 429, "RATE_LIMITED");
    }
    if (await overGlobalLimit()) return errorJson("Lots of people are checking their apps right now. Please try again in a few minutes.", 429, "BUSY");

    // com e-mail, primeiro a lista de espera: se o e-mail não for gravado, o teste não começa
    const ownHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const waitlist: JoinResult | null = !email
      ? null
      : await joinWaitlist({
      email,
      appUrl: url.href.slice(0, 300),
      invitedBy: cleanRef(body.ref),
      utm: cleanUtm(body.utm),
      referrer: referrerHost(body.referrer, ownHost),
      form: "check",
      ipHash,
    });
    const refCode = !waitlist || waitlist.status === "rate_limited" ? null : waitlist.refCode;
    // a primeira origem e a página do teste: opcionais, nunca impedem o teste de começar
    await addWaitlistContext(refCode, { firstTouch: cleanFirstTouch(request, body.firstTouch, ownHost), conversionPath: cleanConversionPath(body.conversionPath) });

    const { id, deleteToken } = await createCheck(url.href, ipHash, undefined, { utm: cleanUtm(body.utm), referrer: referrerHost(body.referrer, ownHost) });
    after(() => runQueuedCheck(id, body.locale === "pt" ? "pt" : "en", { probeFiles: body.allowed === true, explore: body.allowed === true, account }));
    // com e-mail: liga o teste à inscrição (o e-mail sobre os problemas sai depois, pelo agendamento) e dá as boas-vindas
    if (refCode) {
      after(async () => {
        await linkCheck(refCode, id);
        if (waitlist?.status === "joined") await sendWelcome(refCode);
      });
    }
    // o token fica só no navegador de quem criou o teste: é o que permite apagar o relatório
    return json({ id, url: url.href, deleteToken, waitlist: refCode && waitlist ? { ...waitlist, contextToken: contextToken(refCode) } : waitlist }, 201);
  } catch (error) {
    if (error instanceof InvalidUrlError) return errorJson(error.message, 400, "INVALID_URL");
    if (error instanceof ConfigError) return errorJson("Free checks aren't available right now. Please try again later.", 503, "NOT_CONFIGURED");
    console.error("app check create failed", error);
    return errorJson("We couldn't start the check. Please try again.", 500, "CHECK_ERROR");
  }
}
