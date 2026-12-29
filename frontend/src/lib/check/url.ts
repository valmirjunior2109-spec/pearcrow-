import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * A URL que a pessoa cola para o teste grátis, e só se for um endereço público: nada de localhost,
 * IP de rede interna ou porta fora do padrão. É a proteção contra SSRF: o teste abre um navegador
 * no nosso servidor, então não pode ser apontado para dentro da nossa rede.
 */

/** O código diz ao formulário (e ao funil) por que a URL não serve, para a mensagem apontar o conserto certo. */
export type InvalidUrlCode = "INVALID_URL" | "URL_LOCAL" | "URL_NO_DOMAIN" | "URL_NOT_FOUND";

export class InvalidUrlError extends Error {
  constructor(
    message: string,
    readonly code: InvalidUrlCode = "INVALID_URL",
  ) {
    super(message);
  }
}

/**
 * Quem cola do chat ou do celular traz texto junto ("meu app: https://x.lovable.app!"): fica só o endereço.
 * O resultado passa pelas mesmas validações de qualquer URL.
 */
function pickAddress(text: string): string {
  if (/\s/.test(text)) {
    const found = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?/i.exec(text);
    // um e-mail no meio do texto não é o endereço do app
    if (found && text[found.index - 1] !== "@" && text[found.index + found[0].length] !== "@") text = found[0];
  }
  return text.replace(/^[<("'`]+|[>)"'`,;!]+$/g, "");
}

const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home.arpa", ".intranet", ".corp"];

/** Normaliza a URL (com caminho e query, sem #, sem usuário e senha) ou explica por que não dá. */
export function normalizeAppUrl(raw: unknown): URL {
  if (typeof raw !== "string" || !raw.trim()) throw new InvalidUrlError("Enter your app's URL.");
  let text = pickAddress(raw.trim());
  if (text.length > 2048) throw new InvalidUrlError("That URL is too long.");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new InvalidUrlError("That doesn't look like a valid URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new InvalidUrlError("Only http and https URLs can be checked.");
  if (url.username || url.password) throw new InvalidUrlError("Remove the username or password from the URL.");

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host === "localhost" || BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    throw new InvalidUrlError("That address only opens on your computer. Paste the published link, like myapp.vercel.app.", "URL_LOCAL");
  }
  if (url.port && url.port !== "80" && url.port !== "443") throw new InvalidUrlError("Custom ports can't be checked. Use your public deployment URL.");
  if (isIP(host.replace(/^\[|\]$/g, ""))) throw new InvalidUrlError("Enter your app's domain name, not an IP address.");
  if (!host.includes(".")) throw new InvalidUrlError("That's missing the domain. Paste the full link, like myapp.vercel.app.", "URL_NO_DOMAIN");

  url.hash = "";
  url.hostname = host;
  return url;
}

/** O endereço é de rede privada, loopback, link-local ou reservado? */
export function isPrivateAddress(address: string): boolean {
  const ip = address.replace(/^\[|\]$/g, "").toLowerCase();
  const version = isIP(ip);
  if (version === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (version === 6) {
    if (ip === "::" || ip === "::1") return true;
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(ip);
    if (mapped) return isPrivateAddress(mapped[1]);
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(ip) || ip.startsWith("64:ff9b:") || ip.startsWith("2001:db8");
  }
  return true; // não é um IP: na dúvida, bloqueia
}

/** Resolve o domínio e recusa se qualquer endereço dele cair numa rede interna. */
export async function assertPublicHost(url: URL): Promise<void> {
  let addresses: { address: string }[];
  try {
    addresses = await lookup(url.hostname, { all: true, verbatim: true });
  } catch {
    throw new InvalidUrlError("We couldn't find that website. Open it in another tab and copy the link from there.", "URL_NOT_FOUND");
  }
  if (!addresses.length || addresses.some((entry) => isPrivateAddress(entry.address))) {
    throw new InvalidUrlError("That address can't be checked.");
  }
}

/** Para o navegador: o pedido vai para um host que nunca deveria ser acessado? */
export function isBlockedRequestHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true;
  return isIP(host) ? isPrivateAddress(host) : false;
}
