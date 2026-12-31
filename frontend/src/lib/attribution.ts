import { UTM_KEYS, type Utm } from "@/lib/waitlist";

/**
 * A origem da visita: de qual campanha (UTM) e de qual site a pessoa chegou, e em que página entrou.
 * Fica só na memória da página e vai junto do pedido; nenhum cookie é gravado.
 *
 * - Só guarda o domínio do site de origem, nunca a URL completa de onde a pessoa veio.
 * - Serve só para analytics e segmentação: o servidor valida tudo e nunca decide nada sensível com isso.
 */

/** O cookie que existia até dezembro de 2026; hoje só é apagado. */
export const ATTRIBUTION_COOKIE = "publishub_attribution";

export interface FirstTouch {
  utm: Utm;
  /** O domínio do site de onde a pessoa veio (news.ycombinator.com), sem www. Vazio quando direto. */
  referrer: string;
  /** O caminho da primeira página (/check, /pt), sem query. */
  landing: string;
  /** Quando (ISO). */
  at: string;
}

const UUID_IN_PATH = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/** O caminho sem ids de relatório (/check/[id]): o que importa é o tipo de página. */
export function cleanPath(pathname: string): string {
  return pathname.replace(UUID_IN_PATH, "[id]").slice(0, 200) || "/";
}

/** As UTMs da URL atual (só as conhecidas, até 100 caracteres cada). */
export function utmFromUrl(search: string): Utm {
  const params = new URLSearchParams(search);
  const utm: Utm = {};
  for (const key of UTM_KEYS) {
    const value = params.get(key)?.trim();
    if (value) utm[key] = value.slice(0, 100);
  }
  return utm;
}

/** Só o domínio do referrer, se for de outro site. */
export function referrerDomain(referrer: string, ownHost: string): string {
  if (!referrer) return "";
  try {
    const url = new URL(referrer);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    return host === ownHost.toLowerCase().replace(/^www\./, "") ? "" : host.slice(0, 120);
  } catch {
    return "";
  }
}

/** O que esta visita traz: a campanha da URL, o domínio de origem e a página onde a pessoa entrou. Nada fica guardado. */
let current: FirstTouch | null = null;

/**
 * A origem desta visita, só em memória (sem cookie, sem armazenamento). Antes ficava 90 dias no cookie
 * publishub_attribution; agora esse cookie é apagado do navegador de quem ainda o tem.
 */
export function captureFirstTouch(): FirstTouch | null {
  if (typeof window === "undefined") return null;
  if (current) return current;
  try {
    // apaga o cookie antigo de quem visitou antes desta mudança
    if (document.cookie.includes(`${ATTRIBUTION_COOKIE}=`)) document.cookie = `${ATTRIBUTION_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
  } catch {
    // cookies bloqueados: nada para apagar
  }
  current = {
    utm: utmFromUrl(window.location.search),
    referrer: referrerDomain(document.referrer, window.location.hostname),
    landing: cleanPath(window.location.pathname),
    at: new Date().toISOString(),
  };
  return current;
}

/** O que a inscrição leva além da origem da aba: a primeira origem e a página onde a pessoa se inscreveu. */
export function conversionContext(): { firstTouch: FirstTouch | null; conversionPath: string } {
  if (typeof window === "undefined") return { firstTouch: null, conversionPath: "/" };
  return { firstTouch: captureFirstTouch(), conversionPath: cleanPath(window.location.pathname) };
}
