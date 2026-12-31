import type { HTTPResponse } from "puppeteer-core";

/**
 * As verificações de segurança do teste (/check). Regras:
 *   - só leitura: lê o HTML e os scripts que o navegador já baixou, os headers da página, e faz poucos GETs;
 *   - nenhum segredo sai daqui: um achado diz o TIPO da chave e o arquivo, nunca o valor nem um pedaço dele;
 *   - na dúvida, não acusa: chaves públicas por design (anon do Supabase, pk_ do Stripe, AIza do Google) não são falha;
 *   - os GETs em /.env e /.git/HEAD só rodam quando quem pediu o teste declarou que pode testar o app (probeFiles).
 * Não testa regras de acesso (RLS, um usuário lendo dados de outro): isso exige login e está em desenvolvimento.
 */

/** Um segredo encontrado: o rótulo é igual nos dois idiomas (marca e prefixo). */
export interface SecretHit {
  label: string;
  url: string;
}

export interface SecurityFindings {
  /** Quantos arquivos (HTML e scripts do próprio app) foram lidos. */
  scanned: number;
  secrets: SecretHit[];
  /** null = não verificado (sem a declaração de que a pessoa pode testar o app). */
  files: { path: string; url: string }[] | null;
  /** Nomes dos headers de proteção que faltam na página inicial; null = não deu para ler. */
  missingHeaders: string[] | null;
  cookies: { name: string; missing: string[] }[];
  cors: string[];
  sourceMaps: string[];
}

// ---------------------------------------------------------------- segredos

const PATTERNS: { label: string; re: RegExp; group?: number }[] = [
  { label: "Stripe (sk_live)", re: /\bsk_live_[A-Za-z0-9]{20,}/g },
  { label: "Stripe (rk_live)", re: /\brk_live_[A-Za-z0-9]{20,}/g },
  { label: "Stripe webhook (whsec)", re: /\bwhsec_[A-Za-z0-9+/]{24,}/g },
  { label: "Supabase (sb_secret)", re: /\bsb_secret_[A-Za-z0-9_-]{20,}/g },
  { label: "Anthropic (sk-ant)", re: /\bsk-ant-[A-Za-z0-9]+-[A-Za-z0-9_-]{30,}/g },
  { label: "OpenAI (sk-proj)", re: /\bsk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{30,}/g },
  { label: "OpenAI (sk)", re: /\bsk-[A-Za-z0-9]{20}T3BlbkFJ[A-Za-z0-9]{20}\b/g },
  { label: "GitHub (ghp)", re: /\bgh[pousr]_[A-Za-z0-9]{36}\b/g },
  { label: "GitHub (github_pat)", re: /\bgithub_pat_[A-Za-z0-9]{22}_[A-Za-z0-9]{40,}/g },
  { label: "Slack (xox)", re: /\bxox[bp]-\d{8,}-[A-Za-z0-9-]{20,}/g },
  { label: "SendGrid (SG)", re: /\bSG\.[A-Za-z0-9_-]{20,24}\.[A-Za-z0-9_-]{40,46}\b/g },
  { label: "Resend (re)", re: /\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{20,28}\b/g },
  { label: "Private key (PEM)", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----(?:\\n|\\r|\s)*([A-Za-z0-9+/=\\\s]{100,})/g, group: 1 },
  { label: "Database URL (postgres)", re: /\bpostgres(?:ql)?:\/\/[^\s:"'`/@]+:([^\s"'`/@]{8,})@(?!localhost|127\.|example|host\b|db:)[^\s"'`/]+\.[a-z]{2,}/g, group: 1 },
];

const JWT_RE = /\beyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{20,}/g;
const PLACEHOLDER = /xxxx|\*{3}|\.{3}|your[_-]?|example|placeholder|changeme|1234567890|\$\{|<[a-z]/i;

/** Uma chave de verdade é variada; "sk_live_0000…" e textos de exemplo não são. Uma senha (group) pode ser mais curta. */
function looksReal(value: string, distinct: number): boolean {
  return !PLACEHOLDER.test(value) && new Set(value).size >= distinct;
}

/** O papel dentro do JWT do Supabase: só service_role é segredo (a anon é pública por design). */
function isServiceRole(payload: string): boolean {
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { role?: unknown };
    return data.role === "service_role";
  } catch {
    return false;
  }
}

/** Os tipos de segredo que aparecem num texto. Devolve só rótulos. */
export function findSecrets(text: string): string[] {
  const found = new Set<string>();
  for (const { label, re, group } of PATTERNS) {
    for (const match of text.matchAll(re)) {
      if (looksReal(match[group ?? 0], group ? 6 : 14)) {
        found.add(label);
        break;
      }
    }
  }
  for (const match of text.matchAll(JWT_RE)) {
    if (isServiceRole(match[1])) {
      found.add("Supabase (service_role)");
      break;
    }
  }
  return [...found];
}

// ---------------------------------------------------------------- headers e cookies

export function missingSecurityHeaders(headers: Record<string, string>, https: boolean): string[] {
  const csp = headers["content-security-policy"] ?? "";
  const missing: string[] = [];
  if (!csp) missing.push("Content-Security-Policy");
  if (!headers["x-frame-options"] && !/frame-ancestors/i.test(csp)) missing.push("X-Frame-Options / frame-ancestors");
  if (https && !headers["strict-transport-security"]) missing.push("Strict-Transport-Security");
  if (!/nosniff/i.test(headers["x-content-type-options"] ?? "")) missing.push("X-Content-Type-Options");
  return missing;
}

const SESSION_COOKIE = /sess|auth|jwt|(?:^|[-_.])(?:sid|token)(?:$|[-_.])/i;
/** Cookies que o JavaScript precisa ler por design: o token de CSRF e a sessão do supabase-js (sb-…-auth-token). */
const READABLE_COOKIE = /csrf|xsrf|^sb-/i;

/** Cookies de sessão sem as proteções básicas (o puppeteer junta vários Set-Cookie com quebra de linha). */
export function weakCookies(setCookie: string | undefined, https: boolean): SecurityFindings["cookies"] {
  return (setCookie ?? "").split("\n").flatMap((line) => {
    const [pair, ...attributes] = line.split(";").map((part) => part.trim());
    const name = pair.split("=")[0];
    if (!name || !SESSION_COOKIE.test(name)) return [];
    const has = (attribute: string) => attributes.some((a) => a.toLowerCase() === attribute);
    const missing = [!has("httponly") && !READABLE_COOKIE.test(name) && "HttpOnly", https && !has("secure") && "Secure"].filter(Boolean) as string[];
    return missing.length ? [{ name: name.slice(0, 60), missing }] : [];
  });
}

// ---------------------------------------------------------------- o que o navegador baixou

const MAX_FILES = 60;
const MAX_FILE_BYTES = 4_000_000;
const MAX_TOTAL_BYTES = 20_000_000;
const MAX_MAPS = 3;
const MAX_CORS = 3;
const FETCH_MS = 4000;
/** Pedidos que podem mudar algo mesmo sendo GET: nunca são repetidos. */
const UNSAFE_PATH = /log-?out|sign-?out|delete|remove|unsubscribe|cancel|destroy/i;

/** Lê cada arquivo do app conforme o navegador baixa. Guarda só os rótulos dos achados, nunca o conteúdo. */
export class SecurityCollector {
  private seen = new Set<string>();
  private pending: Promise<void>[] = [];
  private bytes = 0;
  private scannedFiles: { url: string; labels: string[]; map: string | null }[] = [];
  private apis = new Set<string>();
  private start: { url: string; headers: Record<string, string> } | null = null;

  watch(response: HTTPResponse): void {
    const request = response.request();
    const type = request.resourceType();
    const url = response.url();
    const status = response.status();
    if (!/^https?:/.test(url) || (status >= 300 && status < 400)) return;
    const main = type === "document" && request.isNavigationRequest() && request.frame()?.parentFrame() === null;
    if (main && !this.start && status < 400) this.start = { url, headers: response.headers() };
    if ((type === "xhr" || type === "fetch") && request.method() === "GET" && status < 400) this.apis.add(url);
    if (type !== "script" && !main) return;
    if (this.seen.has(url) || this.seen.size >= MAX_FILES || this.bytes >= MAX_TOTAL_BYTES) return;
    this.seen.add(url);
    this.pending.push(
      response
        .text()
        .then((text) => {
          if (text.length > MAX_FILE_BYTES) return;
          this.bytes += text.length;
          const map = type === "script" ? (/\/\/[#@]\s*sourceMappingURL=([^\s'"]+)\s*$/.exec(text.slice(-2000))?.[1] ?? null) : null;
          this.scannedFiles.push({ url, labels: findSecrets(text), map: map?.startsWith("data:") ? null : map });
        })
        .catch(() => undefined),
    );
  }

  /** Fecha a leitura e faz os poucos pedidos extras. base: a origem final do app, já conferida como pública. */
  async finish(base: URL, options: { probeFiles: boolean; network: boolean }): Promise<SecurityFindings> {
    await Promise.all(this.pending);
    // só o que é do próprio app: um script de terceiros não é um erro de quem fez o app
    const own = this.scannedFiles.filter((file) => originOf(file.url) === base.origin);
    const secrets = own.flatMap((file) => file.labels.map((label) => ({ label, url: file.url })));
    const start = this.start && originOf(this.start.url) === base.origin ? this.start : null;
    const https = base.protocol === "https:";
    const maps = own.flatMap((file) => (file.map ? resolveOwn(file.map, file.url, base.origin) : [])).slice(0, MAX_MAPS);
    const apis = [...this.apis].filter((url) => originOf(url) === base.origin && !UNSAFE_PATH.test(url)).slice(0, MAX_CORS);
    const keep = async (urls: string[], test: (url: string) => Promise<boolean>) => (await Promise.all(urls.map(async (url) => ((await test(url)) ? url : null)))).filter((url): url is string => url !== null);
    const [files, sourceMaps, cors] = await Promise.all([
      options.network && options.probeFiles ? exposedFiles(base.origin) : null,
      options.network ? keep(maps, isSourceMap) : [],
      options.network ? keep(apis, reflectsAnyOrigin) : [],
    ]);
    return {
      scanned: own.length,
      secrets,
      files,
      missingHeaders: start ? missingSecurityHeaders(start.headers, https) : null,
      cookies: weakCookies(start?.headers["set-cookie"], https),
      cors,
      sourceMaps,
    };
  }
}

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function resolveOwn(path: string, from: string, origin: string): string[] {
  try {
    const url = new URL(path, from);
    return url.origin === origin ? [url.href] : [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------- os pedidos extras

const HEADERS = { "user-agent": "PearcrowCheck/1.0 (+https://pearcrow.com/security)" };

/** O começo de uma resposta 200 que não é HTML (apps de página única devolvem o index.html para qualquer caminho). */
async function head(url: string, max = 4096): Promise<string | null> {
  const response = await fetch(url, { redirect: "manual", headers: HEADERS, signal: AbortSignal.timeout(FETCH_MS) }).catch(() => null);
  if (!response) return null;
  const reader = response.body?.getReader();
  try {
    if (response.status !== 200 || /text\/html/i.test(response.headers.get("content-type") ?? "") || !reader) return null;
    const decoder = new TextDecoder();
    let text = "";
    while (text.length < max) {
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
    }
    text = text.slice(0, max);
    return text.trimStart().startsWith("<") ? null : text;
  } catch {
    return null;
  } finally {
    await reader?.cancel().catch(() => undefined);
  }
}

/** Um .env de verdade, com pelo menos uma variável que não é pública por prefixo (NEXT_PUBLIC_, VITE_…). */
export function isEnvFile(text: string): boolean {
  const names = [...text.matchAll(/^(?:export\s+)?([A-Z][A-Z0-9_]{2,})\s*=\s*\S/gm)].map((m) => m[1]);
  return names.some((name) => !/^(NEXT_PUBLIC_|VITE_|REACT_APP_|PUBLIC_|EXPO_PUBLIC_|NUXT_PUBLIC_|NODE_ENV$|PORT$)/.test(name));
}

async function exposedFiles(origin: string): Promise<{ path: string; url: string }[]> {
  const probes: [string, (text: string) => boolean][] = [
    ["/.env", isEnvFile],
    ["/.git/HEAD", (text) => /^(ref: refs\/|[0-9a-f]{40}\s*$)/.test(text)],
  ];
  const results = await Promise.all(
    probes.map(async ([path, test]) => {
      const text = await head(`${origin}${path}`);
      return text !== null && test(text) ? { path, url: `${origin}${path}` } : null;
    }),
  );
  return results.filter((r): r is { path: string; url: string } => r !== null);
}

async function isSourceMap(url: string): Promise<boolean> {
  const text = await head(url);
  return text !== null && text.trimStart().startsWith("{") && /"(version|sources|mappings)"/.test(text);
}

const PROBE_ORIGIN = "https://cors-test.pearcrow.com";

/** A API aceita qualquer site E permite cookies: outro site conseguiria ler a resposta com o login da pessoa. */
async function reflectsAnyOrigin(url: string): Promise<boolean> {
  const response = await fetch(url, { redirect: "manual", headers: { ...HEADERS, origin: PROBE_ORIGIN }, signal: AbortSignal.timeout(FETCH_MS) }).catch(() => null);
  if (!response) return false;
  await response.body?.cancel().catch(() => undefined);
  return response.headers.get("access-control-allow-origin") === PROBE_ORIGIN && response.headers.get("access-control-allow-credentials") === "true";
}
