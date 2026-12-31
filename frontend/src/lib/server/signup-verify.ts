import { assertPublicHost } from "@/lib/check/url";
import { USER_AGENT } from "@/lib/check/run";
import { sign, verifySignature } from "./request";

/**
 * A prova de que o site é de quem pede o teste de cadastro. O teste cria uma conta de verdade, então ele só
 * roda num app cujo dono colocou esta meta tag na página inicial:
 *
 *   <meta name="publishub-verification" content="TOKEN">
 *
 * O token é uma assinatura HMAC do host (nada guardado no banco): o mesmo host sempre recebe o mesmo token,
 * e um token não serve para outro host.
 */

const LABEL = "signup-verify";
export const VERIFY_META = "publishub-verification";

export const verificationToken = (host: string) => sign(LABEL, host.toLowerCase());

export const metaTag = (host: string) => `<meta name="${VERIFY_META}" content="${verificationToken(host)}">`;

const META_RE = new RegExp(`<meta[^>]+name=["']${VERIFY_META}["'][^>]*>`, "gi");
const CONTENT_RE = /content=["']([^"']+)["']/i;

/** Lê o HTML da página (seguindo até 3 redirecionamentos, todos para endereços públicos) e procura o token do host. */
export async function hasVerification(url: URL): Promise<boolean> {
  let current = url;
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicHost(current);
    const response = await fetch(current, { redirect: "manual", headers: { "user-agent": USER_AGENT, accept: "text/html" }, signal: AbortSignal.timeout(8000) });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel().catch(() => undefined);
      const next = new URL(location, current);
      // o token vale para o host pedido: redirecionar para outro domínio não conta como prova
      if (next.hostname !== url.hostname && next.hostname !== `www.${url.hostname}` && `www.${next.hostname}` !== url.hostname) return false;
      current = next;
      continue;
    }
    const html = (await response.text()).slice(0, 200_000);
    for (const tag of html.match(META_RE) ?? []) {
      const content = CONTENT_RE.exec(tag)?.[1];
      if (content && (verifySignature(LABEL, url.hostname.toLowerCase(), content) || verifySignature(LABEL, current.hostname.toLowerCase(), content))) return true;
    }
    return false;
  }
  return false;
}
