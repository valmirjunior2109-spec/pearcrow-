import type { Browser, HTTPRequest, Page } from "puppeteer-core";
import type { Locale } from "../i18n";
import { CHECK_TEXT } from "./text";
import { launchBrowser } from "./browser";
import { explore, type Decide } from "./explore";
import type { Credentials } from "./login";
import { buildReplay, type ReplayFrame } from "./replay";
import { isHydrationError, isNotFoundScreen } from "./page";
import { SecurityCollector, type SecurityFindings } from "./security";
import type { ActionStep, CheckItem, CheckResult, CheckScreenshots, ExploreResult, VisitedPage } from "./types";
import { assertPublicHost, isBlockedRequestHost } from "./url";

/**
 * O teste grátis (/check), sem banco: abre o app num Chromium de verdade, no desktop e no celular,
 * visita até MAX_PAGES páginas internas como um usuário faria, confere os links internos (por HTTP e
 * na tela) e devolve as verificações. Nunca envia formulários, nunca faz login e nunca clica em nada que mude
 * dados: só abre páginas públicas. Quem chama (a rota da API ou o script de lote) guarda o resultado.
 */

export const USER_AGENT = "PearcrowCheck/1.0 (+https://pearcrow.com/check)";
const DESKTOP_UA = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0 Safari/537.36 ${USER_AGENT}`;
const MOBILE_UA = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1 ${USER_AGENT}`;

/** Páginas internas visitadas no navegador, além da primeira. */
const MAX_PAGES = 3;
/** Links internos conferidos: primeiro por HTTP e, os que respondem, também na tela do navegador. */
const MAX_LINKS = 25;
/** Abas abertas ao mesmo tempo para conferir os links na tela. */
const LINK_TABS = 4;
/** A mesma página aberta tantas vezes seguidas numa só visita: ela recarrega sem parar. */
const RELOAD_LIMIT = 5;
/** Com menos tempo que isto, não abre mais nenhum link: uma visita normal leva de 2 a 4 segundos. */
const LINK_RESERVE_MS = 5000;
/** Uma visita a um link nunca passa disto, nem do prazo do teste. */
const LINK_VISIT_MS = 11000;
/** O site respondeu 429 ("devagar"): quanto esperar antes de tentar de novo, se ele não disser. */
const SLOW_DOWN_MS = 3000;
const SLOW_DOWN_MAX_MS = 6000;
/** Depois de um 429, o intervalo entre um pedido e o outro, um de cada vez. */
const SLOW_GAP_MS = 700;
/** Com tantos 429 seguidos mesmo devagar, para de pedir. */
const MAX_LIMITED = 2;
const PHONE_WIDTH = 390;
const MAX_ITEMS = 8;
const TEXT_MAX = 240;
/** Acima disso, "carrega devagar" (o tempo até o evento load). */
const SLOW_MS = 4000;

/** Arquivos, não páginas: conferidos só por HTTP. */
const FILE_LINK = /\.(pdf|zip|png|jpe?g|gif|svg|webp|mp4|mp3|csv|xml|json|txt|dmg|exe|apk)$/i;
/** Links que podem mudar algo do lado do app (sair, apagar…): nunca são abertos. */
const UNSAFE_LINK = /log-?out|sign-?out|delete|remove|unsubscribe|cancel|destroy/i;
/** Os links que mais valem a visita: cadastro, login, preços, painel. */
const KEY_LINK = /sign-?up|register|get-?started|start|login|log-?in|sign-?in|pricing|plans?|dashboard|app|account|checkout|cart|contact|demo/i;

export interface CheckOptions {
  /** Prazo total, em ms: o que não couber fica de fora (e o relatório diz). */
  deadlineMs: number;
  /** O idioma do relatório (padrão: inglês). */
  locale?: Locale;
  /**
   * Procura /.env e /.git/HEAD. Só com a declaração de quem pediu o teste de que pode testar o app: o script de lote
   * e o de outreach, que abrem apps de outras pessoas, não ligam isto.
   */
  probeFiles?: boolean;
  /** O agente que usa o app depois das verificações. Só quando quem pediu pode testar o app, como em probeFiles. */
  explore?: { deadlineMs: number; decide?: Decide; account?: Credentials; onStep?: (steps: ActionStep[]) => void };
}

export interface CheckRun {
  result: CheckResult;
  screenshots: CheckScreenshots;
}

export interface PageLog {
  jsErrors: string[];
  consoleErrors: string[];
  failed: { url: string; reason: string; sameOrigin: boolean; server: boolean }[];
  insecure: string[];
  /** A página passou do RELOAD_LIMIT. */
  reloading: boolean;
  /** Para o agente: pedidos feitos, envios bloqueados e janelas de aviso abertas. */
  requests: number;
  blockedWrites: number;
  dialogs: number;
  /** Respostas 429 do próprio app: ele limitou o ritmo do teste, o que não é um erro dele. */
  limited: number;
  /** O Retry-After da última delas. */
  retryAfter?: string;
  /** A navegação virou um download (instalador, PDF): não é uma página. */
  download?: boolean;
}

/** O ritmo do teste, dividido entre tudo o que faz pedidos ao app. */
export interface Pace {
  limited: boolean;
  waitMs: number;
  /** Quantas páginas ainda podem ser abertas de novo por causa de um 429. */
  retries: number;
}

export const newPace = (): Pace => ({ limited: false, waitMs: SLOW_DOWN_MS, retries: 3 });

/** O site pediu calma: daqui em diante, um pedido de cada vez, depois da espera que ele pediu (até um teto). */
function slowDown(pace: Pace, retryAfter?: string | null) {
  const seconds = retryAfter ? Number(retryAfter) : NaN;
  pace.limited = true;
  pace.waitMs = Number.isFinite(seconds) ? Math.min(SLOW_DOWN_MAX_MS, Math.max(1000, seconds * 1000)) : SLOW_DOWN_MS;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

class ReloadLoopError extends Error {
  constructor() {
    super("The page keeps reloading itself.");
  }
}

export const clip = (text: string, max = TEXT_MAX) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export function shortUrl(raw: string): string {
  try {
    const url = new URL(raw);
    return clip(`${url.host}${url.pathname}${url.search}`, 140);
  } catch {
    return clip(raw, 140);
  }
}

export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export interface Tab {
  page: Page;
  log: PageLog;
  /** Só rejeita, e só quando a página entra em loop de recarga. */
  reloadLoop: Promise<never>;
  /** Ligado enquanto o agente usa um elemento: nada que envie dados sai do navegador. */
  guard: { active: boolean };
}

/** Analytics e relatórios de erro disparam em todo clique: são parados também, mas não dizem nada sobre a ação. */
const TELEMETRY = /posthog|google-analytics|analytics\.google|googletagmanager|doubleclick|segment\.(?:io|com)|mixpanel|amplitude|sentry|hotjar|clarity\.ms|plausible|umami|datadoghq|bugsnag|logrocket|fullstory|intercom|facebook\.com\/tr|\/_vercel\/|\/ingest\/|\/collect(?:\?|$)|\/telemetry/i;

/** GraphQL usa POST também para ler: uma query passa, uma mutation não. */
function isRead(request: HTTPRequest): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method())) return true;
  try {
    const body = JSON.parse(request.postData() ?? "") as { query?: unknown };
    return typeof body.query === "string" && /^\s*(query\b|\{)/.test(body.query);
  } catch {
    return false;
  }
}

/**
 * Uma aba com o bloqueio de rede interna e o registro de erros (JavaScript, console e rede).
 * A aba "leve" não baixa imagens nem fontes: serve para ler o texto da tela, não para o visual.
 */
export async function preparePage(browser: Browser, origin: string, { mobile = false, light = false, security, guard: guarded = false }: { mobile?: boolean; light?: boolean; security?: SecurityCollector; guard?: boolean } = {}): Promise<Tab> {
  const page = await browser.newPage();
  const log: PageLog = { jsErrors: [], consoleErrors: [], failed: [], insecure: [], reloading: false, requests: 0, blockedWrites: 0, dialogs: 0, limited: 0, download: false };
  const guard = { active: false };
  const blocked = new WeakSet<HTTPRequest>();
  const opened = new Map<string, number>();
  let stop: (error: Error) => void = () => undefined;
  const reloadLoop = new Promise<never>((_, reject) => {
    stop = reject;
  });
  // pode rejeitar quando ninguém está esperando (a página já carregou): o log.reloading guarda o resultado
  reloadLoop.catch(() => undefined);

  await page.setUserAgent(mobile ? MOBILE_UA : DESKTOP_UA);
  await page.setViewport(mobile ? { width: PHONE_WIDTH, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { width: 1280, height: 800 });
  await page.setRequestInterception(true);

  // uma página nova (não uma troca de tela por JavaScript) carregando: os pedidos dela são os de qualquer visita
  let newDocument = false;
  if (guarded) {
    // o que a página manda ao fechar não passa pela interceptação do navegador: é parado dentro da própria página
    await page.evaluateOnNewDocument(`(() => {
      navigator.sendBeacon = () => true;
      const send = window.fetch;
      window.fetch = function (input, init) {
        const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
        const keep = (init && init.keepalive) || (input && input.keepalive);
        if (keep && method !== "GET" && method !== "HEAD") return Promise.resolve(new Response(null, { status: 204 }));
        return send.apply(this, arguments);
      };
    })()`);
    page.on("framenavigated", (frame) => {
      if (frame !== page.mainFrame() || !newDocument) return;
      newDocument = false;
      guard.active = false;
    });
    // um alert() ou "tem certeza?" pararia a página: fecha sempre com "não"
    page.on("dialog", (dialog) => {
      log.dialogs += 1;
      void dialog.dismiss().catch(() => undefined);
    });
    page.on("popup", (popup) => {
      log.dialogs += 1;
      void popup?.close().catch(() => undefined);
    });
  }

  page.on("request", (request: HTTPRequest) => {
    const telemetry = request.resourceType() === "ping" || TELEMETRY.test(request.url());
    if (!telemetry) log.requests += 1;
    if (guard.active) {
      const leaving = request.isNavigationRequest() && request.frame() === page.mainFrame() && !sameOrigin(request.url(), origin) && /^https?:/.test(request.url());
      if (leaving || !isRead(request)) {
        if (leaving || !telemetry) log.blockedWrites += 1;
        blocked.add(request);
        return void request.abort("blockedbyclient").catch(() => undefined);
      }
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) newDocument = true;
    }
    let host = "";
    try {
      host = new URL(request.url()).hostname;
    } catch {
      // data: e blob: não têm host e não saem para a rede
    }
    // a página abrindo ela mesma de novo (location.replace, meta refresh). Um redirecionamento do servidor não conta.
    if (request.isNavigationRequest() && request.frame() === page.mainFrame() && !request.redirectChain().length) {
      const times = (opened.get(request.url()) ?? 0) + 1;
      opened.set(request.url(), times);
      if (times >= RELOAD_LIMIT) {
        log.reloading = true;
        stop(new ReloadLoopError());
        blocked.add(request);
        return void request.abort("blockedbyclient").catch(() => undefined);
      }
    }
    const type = request.resourceType();
    // vídeos e áudio não mudam o resultado e deixam o teste lento
    if ((host && isBlockedRequestHost(host)) || type === "media" || (light && (type === "image" || type === "font"))) {
      blocked.add(request);
      return void request.abort("blockedbyclient").catch(() => undefined);
    }
    return void request.continue().catch(() => undefined);
  });
  page.on("pageerror", (error) => {
    if (log.jsErrors.length < 50) log.jsErrors.push(clip(error instanceof Error ? error.message : String(error)));
  });
  page.on("console", (message) => {
    // "Failed to load resource" repete o que a verificação de rede já mostra
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource") && log.consoleErrors.length < 50) log.consoleErrors.push(clip(message.text()));
  });
  page.on("requestfailed", (request) => {
    if (blocked.has(request) || ignoredRequest(request)) return;
    const reason = request.failure()?.errorText ?? "failed";
    // a página trocou antes de o pedido terminar: não é um erro do app
    if (reason.includes("ERR_ABORTED")) return;
    log.failed.push({ url: request.url(), reason, sameOrigin: sameOrigin(request.url(), origin), server: false });
  });
  page.on("response", (response) => {
    security?.watch(response);
    const status = response.status();
    const url = response.url();
    const request = response.request();
    if (request.isNavigationRequest() && request.frame() === page.mainFrame() && isDownload(status, response.headers())) log.download = true;
    if (status === 429 && sameOrigin(url, origin)) {
      log.limited += 1;
      log.retryAfter = response.headers()["retry-after"];
    }
    if (status >= 400 && !ignoredRequest(response.request())) log.failed.push({ url, reason: `HTTP ${status}`, sameOrigin: sameOrigin(url, origin), server: status >= 500 });
    if (origin.startsWith("https:") && url.startsWith("http:")) log.insecure.push(url);
  });
  return { page, log, reloadLoop, guard };
}

/** O endereço entrega um arquivo (instalador, PDF, zip) em vez de uma página: o navegador baixa e a navegação "falha", mas nada quebrou. */
export function isDownload(status: number, headers: Record<string, string>): boolean {
  if (status < 200 || status >= 300) return false;
  if (/^\s*attachment\b/i.test(headers["content-disposition"] ?? "")) return true;
  const type = (headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  return /^application\//.test(type) && !/(?:^|[/+])(?:xhtml|xml|json|javascript)(?:\+|$)/.test(type);
}

/**
 * Fora da verificação de rede: o documento da página (o status dele já está em "Page loads" e "Key pages
 * open") e o favicon que o navegador pede sozinho, que não quebra nada para quem usa o app.
 */
function ignoredRequest(request: HTTPRequest): boolean {
  if (request.resourceType() === "document" && request.isNavigationRequest()) return true;
  try {
    return /\/favicon\.ico$/i.test(new URL(request.url()).pathname);
  } catch {
    return false;
  }
}

function sameOrigin(raw: string, origin: string): boolean {
  try {
    return new URL(raw).origin === origin;
  } catch {
    return false;
  }
}

/** Abre a página e espera o app montar (SPAs terminam com JavaScript depois do load). */
export async function open({ page, log, reloadLoop }: Tab, url: string, timeoutMs: number): Promise<{ status: number | null; loadMs: number }> {
  const started = Date.now();
  const loading = page.goto(url, { waitUntil: "load", timeout: timeoutMs });
  loading.catch(() => undefined);
  const response = await Promise.race([loading, reloadLoop]);
  const loadMs = Date.now() - started;
  await Promise.race([page.waitForNetworkIdle({ idleTime: 600, timeout: Math.min(5000, timeoutMs) }).catch(() => undefined), reloadLoop]);
  if (log.reloading) throw new ReloadLoopError();
  return { status: response ? response.status() : null, loadMs };
}

/** Abre a página e, se o app responder 429, espera e abre de novo, numa aba nova, se couber no prazo. */
async function openPatiently(newTab: () => Promise<Tab>, url: string, timeoutMs: () => number, pace: Pace, spare: () => number): Promise<{ tab: Tab; status: number | null; loadMs: number | null; error?: unknown }> {
  for (;;) {
    const tab = await newTab();
    const opened = await open(tab, url, timeoutMs()).catch((error: unknown) => ({ status: null, loadMs: null, error }));
    if (tab.log.limited) slowDown(pace, tab.log.retryAfter);
    if (!tab.log.limited || pace.retries <= 0 || spare() < pace.waitMs) return { tab, ...opened };
    pace.retries -= 1;
    await tab.page.close().catch(() => undefined);
    await sleep(pace.waitMs);
  }
}

interface PageFacts {
  title: string | null;
  description: string | null;
  ogImage: boolean;
  viewport: boolean;
  notFound: boolean;
  links: { href: string; text: string }[];
}

/**
 * O que o teste lê da página. O corpo vai como texto para o navegador: assim nenhum helper do
 * compilador (o __name do esbuild/tsx, por exemplo) entra na função que roda dentro da página.
 */
const READ_FACTS = `(() => {
  const content = (selector) => { const el = document.querySelector(selector); return (el && el.content && el.content.trim()) || null; };
  const heading = ((document.querySelector("h1") || {}).textContent || "").trim();
  const title = document.title.trim();
  const body = (document.body && document.body.innerText) || "";
  return {
    title: title || null,
    description: content('meta[name="description"]'),
    ogImage: Boolean(content('meta[property="og:image"]')),
    viewport: Boolean(document.querySelector('meta[name="viewport"]')),
    heading: heading.slice(0, 200),
    body: body.slice(0, 200),
    bodyLength: body.trim().length,
    links: Array.from(document.querySelectorAll("a[href]"))
      .map((a) => ({ href: a.href, text: (a.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 60) }))
      .filter((link) => /^https?:/.test(link.href)),
  };
})()`;

export async function readFacts(page: Page): Promise<PageFacts> {
  const raw = (await page.evaluate(READ_FACTS)) as Omit<PageFacts, "notFound"> & { heading: string; body: string; bodyLength: number };
  const { heading, body, bodyLength, ...facts } = raw;
  return { ...facts, notFound: isNotFoundScreen({ title: facts.title ?? "", heading, body, bodyLength }) };
}

/**
 * A página rola para o lado num celular? Compara com a largura da tela, não com window.innerWidth: quando o
 * conteúdo estoura, o Chrome do celular afasta o zoom e o innerWidth cresce junto, e a conta nunca dava erro.
 * Com overflow-x escondido no html ou no body, o que passa da borda não faz a página rolar.
 */
const READ_OVERFLOW = `(() => {
  const root = getComputedStyle(document.documentElement).overflowX;
  const shown = root === "visible" && document.body ? getComputedStyle(document.body).overflowX : root;
  if (shown === "hidden" || shown === "clip") return false;
  return document.documentElement.scrollWidth > ${PHONE_WIDTH} + 2;
})()`;

/** Os links internos únicos (sem #, sem os que mudam dados), com os mais importantes primeiro. */
function internalLinks(links: PageFacts["links"], base: URL): { url: string; key: boolean }[] {
  const seen = new Set<string>([`${base.origin}${base.pathname}${base.search}`]);
  const found: { url: string; key: boolean }[] = [];
  for (const link of links) {
    let url: URL;
    try {
      url = new URL(link.href);
    } catch {
      continue;
    }
    if (url.origin !== base.origin) continue;
    url.hash = "";
    const clean = `${url.origin}${url.pathname}${url.search}`;
    if (seen.has(clean) || UNSAFE_LINK.test(`${url.pathname} ${link.text}`)) continue;
    seen.add(clean);
    found.push({ url: clean, key: KEY_LINK.test(`${url.pathname} ${link.text}`) });
  }
  return found.sort((a, b) => Number(b.key) - Number(a.key));
}

/** Confere um link por HTTP, sem seguir redirecionamentos (um 3xx conta como funcionando). */
async function probe(url: string): Promise<{ url: string; status: number | null; error?: string; retryAfter?: string | null }> {
  const request = (method: "HEAD" | "GET") =>
    fetch(url, { method, redirect: "manual", headers: { "user-agent": USER_AGENT, accept: "text/html,*/*" }, signal: AbortSignal.timeout(6000) });
  try {
    let response = await request("HEAD");
    if (response.status === 405 || response.status === 501) response = await request("GET");
    await response.body?.cancel().catch(() => undefined);
    return { url, status: response.status, ...(response.status === 429 && { retryAfter: response.headers.get("retry-after") }) };
  } catch (error) {
    return { url, status: null, error: error instanceof Error ? error.message : "unreachable" };
  }
}

/**
 * Confere os links por HTTP. Num 429, espera e segue um por um; o que não der para conferir até `until`
 * volta com status 429, que o relatório mostra como "não conferido", nunca como quebrado.
 */
export async function probeAll(urls: string[], pace: Pace, until: number, concurrency = 5): Promise<LinkResult[]> {
  const queue = [...urls];
  const results: LinkResult[] = [];
  const again: string[] = [];
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (!pace.limited) {
        const next = queue.shift();
        if (!next) return;
        const { retryAfter, ...result } = await probe(next);
        if (result.status === 429) {
          slowDown(pace, retryAfter);
          again.push(next);
        } else results.push(result);
      }
    }),
  );
  let misses = 0;
  let wait = pace.waitMs;
  for (const url of [...again, ...queue]) {
    if (misses >= MAX_LIMITED || Date.now() + wait > until) {
      results.push({ url, status: 429 });
      continue;
    }
    await sleep(wait);
    const { retryAfter, ...result } = await probe(url);
    results.push(result);
    wait = SLOW_GAP_MS;
    if (result.status === 429) {
      misses += 1;
      slowDown(pace, retryAfter);
      wait = pace.waitMs;
    } else misses = 0;
  }
  return results;
}

type ScreenProblem = "notFound" | "reloading";
interface LinkResult {
  url: string;
  status: number | null;
  error?: string;
  /** O link respondeu, mas a página não serve para quem clica. */
  screen?: ScreenProblem;
}

/** Abre um link e olha só a tela: mostra "não encontrado" ou recarrega sem parar? undefined = não deu para ver. */
async function readScreen(browser: Browser, origin: string, url: string, limitMs: number, pace: Pace): Promise<ScreenProblem | "ok" | undefined> {
  const tab = await preparePage(browser, origin, { light: true });
  const look = async () => (await withTimeout(readFacts(tab.page), 3000, "read page")).notFound;
  const visit = async (): Promise<ScreenProblem | "ok"> => {
    await tab.page.goto(url, { waitUntil: "domcontentloaded", timeout: Math.min(5000, limitMs) });
    await tab.page.waitForNetworkIdle({ idleTime: 500, timeout: 2500 }).catch(() => undefined);
    if (!(await look())) return "ok";
    // alguns apps mostram "não encontrado" por um instante, até os dados chegarem: só vale se continuar
    await new Promise((resolve) => setTimeout(resolve, 1200));
    return (await look()) ? "notFound" : "ok";
  };
  try {
    const visiting = visit();
    visiting.catch(() => undefined);
    const screen = await withTimeout(Promise.race([visiting, tab.reloadLoop]), limitMs, "open link");
    // a tela de "devagar" (ou uma página sem os dados que o 429 segurou) não diz nada sobre o link
    return tab.log.limited ? undefined : screen;
  } catch {
    // um link lento ou que a leitura perdeu não é prova de problema
    return tab.log.reloading && !tab.log.limited ? "reloading" : undefined;
  } finally {
    if (tab.log.limited) slowDown(pace, tab.log.retryAfter);
    await withTimeout(tab.page.close(), 2000, "close tab").catch(() => undefined);
  }
}

/** Confere na tela os links que responderam por HTTP, até o prazo. Devolve quantos deu para ver. */
async function readScreens(browser: Browser, origin: string, links: LinkResult[], remaining: () => number, pace: Pace): Promise<number> {
  const queue = [...links];
  let seen = 0;
  let misses = 0;
  await Promise.all(
    Array.from({ length: LINK_TABS }, async (_, tab) => {
      for (;;) {
        // o app limitou o ritmo: segue uma aba só, com intervalo, e desiste se ele continuar limitando
        if (pace.limited && (tab > 0 || misses >= MAX_LIMITED)) return;
        if (pace.limited) await sleep(misses ? pace.waitMs : SLOW_GAP_MS);
        if (remaining() < LINK_RESERVE_MS) return;
        const link = queue.shift();
        if (!link) return;
        // a visita que não couber no que falta é cortada e o link fica como "não deu para ver"; 1 s sobra para fechar
        const screen = await readScreen(browser, origin, link.url, Math.min(LINK_VISIT_MS, remaining() - 1000), pace).catch(() => undefined);
        misses = screen ? 0 : misses + 1;
        if (screen) seen += 1;
        if (screen && screen !== "ok") link.screen = screen;
      }
    }),
  );
  return seen;
}

export async function screenshot(page: Page, quality = 55): Promise<string | undefined> {
  try {
    const data = await withTimeout(page.screenshot({ type: "jpeg", quality, encoding: "base64" }), 8000, "screenshot");
    return `data:image/jpeg;base64,${data}`;
  } catch {
    return undefined;
  }
}

const unique = (items: string[]) => [...new Set(items)];
/** Os erros de JavaScript que podem quebrar a página (sem os que o React conserta sozinho). */
export const crashes = (log: PageLog) => log.jsErrors.filter((message) => !isHydrationError(message));

/** Roda o teste completo. Lança erro só se o navegador nem abrir; problemas do app viram verificações. */
export async function runCheck(target: URL, options: CheckOptions): Promise<CheckRun> {
  const started = Date.now();
  const deadline = started + options.deadlineMs;
  const remaining = () => deadline - Date.now();
  const origin = target.origin;
  const pace = newPace();

  const browser = await launchBrowser();
  const pages: VisitedPage[] = [];
  const screenshots: CheckScreenshots = {};
  const logs: PageLog[] = [];
  let facts: PageFacts | null = null;
  let finalUrl = target.href;
  let startStatus: number | null = null;
  let startLoadMs: number | null = null;
  let startError: string | undefined;
  let mobileOverflow: boolean | null = null;
  let linkResults: LinkResult[] = [];
  let linksSeen = 0;
  const collector = new SecurityCollector();
  let security: SecurityFindings | null = null;
  let actions: ExploreResult | null = null;
  // as telas da visita, para o replay em GIF (relatório completo): a página colada e as páginas internas
  const replayShots: { url: string; image: string }[] = [];

  try {
    // 1. a página colada, no desktop
    const first = await openPatiently(() => preparePage(browser, origin, { security: collector }), target.href, () => Math.min(20000, remaining()), pace, () => remaining() - 20000);
    const desktop = first.tab;
    logs.push(desktop.log);
    if (first.error) startError = first.error instanceof Error ? clip(first.error.message) : "The page didn't load.";
    else {
      startStatus = first.status;
      startLoadMs = first.loadMs;
      finalUrl = desktop.page.url();
    }
    if (!startError) {
      // a página carregou: se a leitura falhar (a página navegou no meio, por exemplo), segue sem os detalhes
      facts = await withTimeout(readFacts(desktop.page), 5000, "read page").catch(() => null);
      screenshots.desktop = await screenshot(desktop.page);
    }
    pages.push({ url: finalUrl, kind: "start", status: startStatus, loadMs: startLoadMs, jsErrors: crashes(desktop.log).length, notFound: facts?.notFound ?? false, error: startError, ...(desktop.log.reloading && { reloading: true }) });

    const base = new URL(finalUrl);
    const links = facts ? internalLinks(facts.links, base) : [];

    // 2. os links internos, por HTTP, em paralelo com o resto. Se o app redirecionou para outro
    // domínio, ele também precisa ser público (o fetch do Node não passa pelo bloqueio do navegador).
    const safeBase = base.hostname === target.hostname || (await assertPublicHost(base).then(() => true, () => false));
    const linkCheck = safeBase && links.length && remaining() > 8000 ? probeAll(links.slice(0, MAX_LINKS).map((l) => l.url), pace, deadline - 7000) : Promise.resolve([]);

    // 3. a mesma página no celular (cabe na tela?)
    if (!startError && remaining() > 12000) {
      const { tab: mobile, ...opened } = await openPatiently(() => preparePage(browser, origin, { mobile: true }), finalUrl, () => Math.min(15000, remaining()), pace, () => remaining() - 15000);
      try {
        if (opened.error) throw opened.error;
        if (opened.status === 429) throw new Error("rate limited");
        mobileOverflow = (await mobile.page.evaluate(READ_OVERFLOW)) as boolean;
        screenshots.mobile = await screenshot(mobile.page);
      } catch {
        mobileOverflow = null;
      }
      await mobile.page.close().catch(() => undefined);
    }

    // 4. a "jornada": até MAX_PAGES páginas internas no navegador, as importantes primeiro
    for (const link of links.slice(0, MAX_PAGES)) {
      if (pace.limited) await sleep(SLOW_GAP_MS);
      if (remaining() < 9000) break;
      const { tab: visit, ...opened } = await openPatiently(() => preparePage(browser, origin, { security: collector }), link.url, () => Math.min(12000, remaining() - 4000), pace, () => remaining() - 12000);
      const entry: VisitedPage = { url: link.url, kind: "linked", status: null, loadMs: null, jsErrors: 0, notFound: false };
      if (opened.status === 429) {
        // o app limitou o ritmo do teste: a página fica como não conferida, sem print nem erros
        pages.push({ ...entry, status: 429 });
        await visit.page.close().catch(() => undefined);
        continue;
      }
      // um link de download (instalador, PDF) não é uma página: o link já é conferido por HTTP
      if (opened.error && visit.log.download) {
        await visit.page.close().catch(() => undefined);
        continue;
      }
      logs.push(visit.log);
      try {
        if (opened.error) throw opened.error;
        entry.status = opened.status;
        entry.loadMs = opened.loadMs;
        entry.notFound = (await withTimeout(readFacts(visit.page), 5000, "read page").catch(() => null))?.notFound ?? false;
      } catch (error) {
        entry.error = error instanceof Error ? clip(error.message) : "The page didn't load.";
      }
      entry.jsErrors = crashes(visit.log).length;
      if (visit.log.reloading) entry.reloading = true;
      pages.push(entry);
      if (remaining() > 9000) {
        const shot = await screenshot(visit.page, 40);
        if (shot) replayShots.push({ url: link.url, image: shot });
      }
      await visit.page.close().catch(() => undefined);
    }

    // 4b. o replay: um GIF com as telas na ordem da visita, antes da leitura dos links (que usa o prazo todo).
    // É um extra: nunca derruba o teste.
    if (screenshots.desktop && replayShots.length && remaining() > 4000) {
      const frames = replayFrames(pages, [{ url: pages[0].url, image: screenshots.desktop }, ...replayShots], options.locale);
      const replay = await withTimeout(buildReplay(browser, frames), Math.min(8000, remaining() - 1000), "replay").catch(() => undefined);
      if (replay) screenshots.replay = replay;
    }

    // 4c. a segurança: o que o navegador já baixou, mais poucos GETs. Nunca derruba o teste.
    if (!startError) {
      security = await withTimeout(collector.finish(base, { probeFiles: options.probeFiles ?? false, network: safeBase && remaining() > 6000 }), Math.max(1000, Math.min(7000, remaining() - 1000)), "security").catch(() => null);
    }

    linkResults = await withTimeout(linkCheck, Math.max(1000, remaining()), "link check").catch(() => []);

    // 5. os links que responderam, agora na tela: um 200 pode desenhar um "404" ou recarregar sem parar
    const visited = new Set(pages.map((page) => page.url));
    const toSee = linkResults.filter((l) => l.status !== null && l.status < 400 && !visited.has(l.url) && !FILE_LINK.test(new URL(l.url).pathname));
    linksSeen = await readScreens(browser, origin, toSee, remaining, pace);

    // 6. o agente usa o app, com o próprio prazo. Nunca derruba o teste.
    if (options.explore && !startError && safeBase) {
      actions = await explore(browser, base, { ...options.explore, locale: options.locale }).catch((error) => {
        console.error("explore failed", error instanceof Error ? error.message : error);
        return null;
      });
    }
  } finally {
    await browser.close().catch(() => undefined);
  }

  const result = buildResult({ target, finalUrl, facts, pages, logs, startStatus, startLoadMs, startError, mobileOverflow, linkResults, linksSeen, security, actions, explored: Boolean(options.explore), durationMs: Date.now() - started, locale: options.locale });
  return { result, screenshots };
}

/** As telas do replay com a faixa de cada página: "2/4 ✓ /pricing" ou "3/4 ✗ /signup · 404". */
export function replayFrames(pages: VisitedPage[], shots: { url: string; image: string }[], locale: Locale = "en"): ReplayFrame[] {
  const byUrl = new Map(pages.map((page) => [page.url, page]));
  return shots.map((shot, i) => {
    const page = byUrl.get(shot.url);
    const problem = page && pageProblem(page, locale);
    let path = shot.url;
    try {
      const url = new URL(shot.url);
      path = url.pathname + url.search;
    } catch {}
    return { image: shot.image, caption: `${i + 1}/${shots.length} ${problem ? "✗" : "✓"} ${path}${problem ? ` · ${problem}` : ""}`, failed: Boolean(problem) };
  });
}

/** O problema de uma página visitada, em poucas palavras (a faixa do replay), ou undefined se ela abriu bem. */
function pageProblem(page: VisitedPage, locale: Locale): string | undefined {
  const pt = locale === "pt";
  if (page.error) return pt ? "não carregou" : "didn't load";
  if (page.status !== null && page.status >= 400 && page.status !== 429) return `HTTP ${page.status}`;
  if (page.notFound) return pt ? "mostra um 404" : "shows a 404";
  if (page.jsErrors > 0) return pt ? `${page.jsErrors} ${page.jsErrors === 1 ? "erro" : "erros"} de JavaScript` : `${page.jsErrors} JavaScript ${page.jsErrors === 1 ? "error" : "errors"}`;
  if (page.reloading) return pt ? "recarrega sem parar" : "reloads nonstop";
  return undefined;
}

interface BuildInput {
  target: URL;
  finalUrl: string;
  facts: PageFacts | null;
  pages: VisitedPage[];
  logs: PageLog[];
  startStatus: number | null;
  startLoadMs: number | null;
  startError?: string;
  mobileOverflow: boolean | null;
  linkResults: LinkResult[];
  /** Quantos desses links foram abertos também no navegador. */
  linksSeen?: number;
  /** null ou ausente = a verificação de segurança não terminou. */
  security?: SecurityFindings | null;
  actions?: ExploreResult | null;
  /** O agente foi pedido neste teste (o Monitor e os scripts não pedem). */
  explored?: boolean;
  durationMs: number;
  locale?: Locale;
}

/** Transforma o que foi observado nas verificações do relatório. Exportada para os testes e o script de lote. */
export function buildResult(input: BuildInput): CheckResult {
  const { facts, pages, logs, startStatus, startLoadMs, startError, mobileOverflow, linkResults } = input;
  const T = CHECK_TEXT[input.locale ?? "en"];
  const L = T.labels;
  const checks: CheckItem[] = [];
  const loaded = !startError && startStatus !== null && startStatus < 400;

  checks.push(
    loaded
      ? { id: "loads", label: L.loads, verdict: facts?.notFound ? "fail" : "pass", detail: facts?.notFound ? T.notFoundScreen : T.responded(startStatus) }
      : startStatus === 429
        ? { id: "loads", label: L.loads, verdict: "warn", detail: T.startLimited }
        : { id: "loads", label: L.loads, verdict: "fail", detail: startError ? T.didntLoad(startError) : T.serverStatus(startStatus) },
  );

  const finalProtocol = (() => {
    try {
      return new URL(input.finalUrl).protocol;
    } catch {
      return input.target.protocol;
    }
  })();
  const insecure = unique(logs.flatMap((log) => log.insecure)).map(shortUrl);
  checks.push(
    finalProtocol !== "https:"
      ? { id: "https", label: L.https, verdict: "fail", detail: T.plainHttp }
      : insecure.length
        ? { id: "https", label: L.https, verdict: "warn", detail: T.insecure(insecure.length), items: insecure.slice(0, MAX_ITEMS) }
        : { id: "https", label: L.https, verdict: "pass", detail: T.httpsOk },
  );

  if (!loaded) {
    // sem a primeira página, o resto não diz nada
    for (const id of ["js_errors", "console", "network", "links", "pages", "mobile", "speed", "preview", "secrets", "exposed_files", "cors", "cookies", "security_headers", "source_maps"] as const) {
      checks.push({ id, label: L[id], verdict: "skip", detail: T.skippedNoLoad });
    }
    return finish(input, checks);
  }

  const jsErrors = unique(logs.flatMap(crashes));
  const hydration = unique(logs.flatMap((log) => log.jsErrors.filter(isHydrationError)));
  checks.push(
    jsErrors.length
      ? { id: "js_errors", label: L.js_errors, verdict: "fail", detail: T.jsFail(jsErrors.length), items: [...jsErrors, ...hydration].slice(0, MAX_ITEMS) }
      : hydration.length
      ? { id: "js_errors", label: L.js_errors, verdict: "warn", detail: T.jsWarn, items: hydration.slice(0, MAX_ITEMS) }
      : { id: "js_errors", label: L.js_errors, verdict: "pass", detail: T.jsOk },
  );

  const consoleErrors = unique(logs.flatMap((log) => log.consoleErrors));
  checks.push(
    consoleErrors.length
      ? { id: "console", label: L.console, verdict: "warn", detail: T.consoleWarn(consoleErrors.length), items: consoleErrors.slice(0, MAX_ITEMS) }
      : { id: "console", label: L.console, verdict: "pass", detail: T.consoleOk },
  );

  // 429 = "devagar": o ritmo é do teste, não de quem usa o app. Não é falha, mas o relatório diz que aconteceu.
  const requests = logs.flatMap((log) => log.failed);
  const failed = requests.filter((f) => f.reason !== "HTTP 429");
  const slowed = unique(requests.filter((f) => f.reason === "HTTP 429").map((f) => f.url)).length;
  const serious = failed.filter((f) => f.sameOrigin || f.server);
  const failedItems = unique(failed.map((f) => `${f.reason} · ${shortUrl(f.url)}`));
  checks.push(
    serious.length
      ? { id: "network", label: L.network, verdict: "fail", detail: T.networkFail(unique(serious.map((f) => f.url)).length), items: failedItems.slice(0, MAX_ITEMS) }
      : failed.length
        ? { id: "network", label: L.network, verdict: "warn", detail: T.networkWarn(unique(failed.map((f) => f.url)).length), items: failedItems.slice(0, MAX_ITEMS) }
        : { id: "network", label: L.network, verdict: "pass", detail: slowed ? T.networkLimited(slowed) : T.networkOk },
  );

  const answered = linkResults.filter((l) => l.status !== 429);
  const unanswered = linkResults.length - answered.length;
  const note = (n: number) => (n ? ` ${T.limited(n)}` : "");
  const broken = answered.filter((l) => l.status === null || l.status >= 400 || l.screen);
  checks.push(
    !linkResults.length
      ? { id: "links", label: L.links, verdict: "skip", detail: T.noLinks }
      : !answered.length
      ? { id: "links", label: L.links, verdict: "skip", detail: T.limited(unanswered) }
      : broken.length
        ? {
            id: "links",
            label: L.links,
            verdict: "fail",
            detail: T.linksFail(broken.length, answered.length) + note(unanswered),
            items: broken.slice(0, MAX_ITEMS).map((l) => `${l.screen === "notFound" ? T.pageNotFound : l.screen === "reloading" ? T.pageReloads : l.status ? `HTTP ${l.status}` : T.unreachable} · ${shortUrl(l.url)}`),
          }
        : { id: "links", label: L.links, verdict: "pass", detail: T.linksOk(answered.length, input.linksSeen ?? 0) + note(unanswered) },
  );

  const visitedPages = pages.filter((p) => p.kind === "linked");
  const linked = visitedPages.filter((p) => p.status !== 429);
  const unopened = visitedPages.length - linked.length;
  const badPages = linked.filter((p) => p.error || (p.status !== null && p.status >= 400) || p.notFound || p.jsErrors > 0);
  checks.push(
    !linked.length && unopened
      ? { id: "pages", label: L.pages, verdict: "skip", detail: T.limited(unopened) }
      : !linked.length
      ? { id: "pages", label: L.pages, verdict: "skip", detail: T.noPages }
      : badPages.length
        ? {
            id: "pages",
            label: L.pages,
            verdict: "fail",
            detail: T.pagesFail(badPages.length, linked.length) + note(unopened),
            items: badPages.map((p) => `${p.reloading ? T.pageReloads : p.error ? T.pageDidntLoad : p.notFound ? T.pageNotFound : p.status !== null && p.status >= 400 ? `HTTP ${p.status}` : T.pageJsErrors(p.jsErrors)} · ${shortUrl(p.url)}`),
          }
        : { id: "pages", label: L.pages, verdict: "pass", detail: T.pagesOk(linked.length) + note(unopened) },
  );

  checks.push(
    mobileOverflow === null
      ? { id: "mobile", label: L.mobile, verdict: "skip", detail: T.mobileSkip }
      : !facts?.viewport
        ? { id: "mobile", label: L.mobile, verdict: "warn", detail: T.noViewport }
        : mobileOverflow
          ? { id: "mobile", label: L.mobile, verdict: "warn", detail: T.overflow }
          : { id: "mobile", label: L.mobile, verdict: "pass", detail: T.mobileOk },
  );

  const seconds = startLoadMs !== null ? `${(startLoadMs / 1000).toFixed(1)} s` : T.unknown;
  checks.push(
    startLoadMs !== null && startLoadMs > SLOW_MS
      ? { id: "speed", label: L.speed, verdict: "warn", detail: T.slow(seconds) }
      : { id: "speed", label: L.speed, verdict: "pass", detail: T.fast(seconds) },
  );

  const missing = [!facts?.title && T.missing.title, !facts?.description && T.missing.description, !facts?.ogImage && T.missing.image].filter(Boolean) as string[];
  checks.push(
    missing.length
      ? { id: "preview", label: L.preview, verdict: "warn", detail: T.previewWarn(missing.join(", ")) }
      : { id: "preview", label: L.preview, verdict: "pass", detail: T.previewOk },
  );

  checks.push(...securityChecks(input.security ?? null, T));

  if (input.explored) {
    const steps = input.actions?.steps ?? [];
    const entered = input.actions?.login;
    const note = entered ? ` ${T.login[entered]}` : "";
    const broken = steps.filter((step) => step.problem);
    const sure = broken.some((step) => step.confirmed);
    checks.push(
      !steps.length
        ? { id: "actions", label: L.actions, verdict: "skip", detail: T.actionsSkip + note }
        : broken.length
          ? { id: "actions", label: L.actions, verdict: sure ? "fail" : "warn", detail: T.actionsFail(broken.length, steps.length, input.actions!.screens) + note }
          : { id: "actions", label: L.actions, verdict: "pass", detail: T.actionsOk(steps.length, input.actions!.screens) + note },
    );
  }

  return finish(input, checks);
}

/** As verificações de segurança. Os itens dizem o tipo e o lugar, nunca o valor de uma chave ou de um cookie. */
function securityChecks(found: SecurityFindings | null, T: (typeof CHECK_TEXT)["en"]): CheckItem[] {
  const L = T.labels;
  const item = (id: "secrets" | "exposed_files" | "cors" | "cookies" | "security_headers" | "source_maps", verdict: CheckItem["verdict"], detail: string, items: string[] = []): CheckItem => ({
    id,
    label: L[id],
    verdict,
    detail,
    ...(items.length && { items: items.slice(0, MAX_ITEMS) }),
  });
  if (!found) {
    return [item("secrets", "skip", T.secretsSkip), ...(["exposed_files", "cors", "cookies", "security_headers", "source_maps"] as const).map((id) => item(id, "skip", T.filesSkip))];
  }
  const secrets = unique(found.secrets.map((s) => `${s.label} · ${shortUrl(s.url)}`));
  const headers = found.missingHeaders;
  return [
    secrets.length ? item("secrets", "fail", T.secretsFail(secrets.length), secrets) : found.scanned ? item("secrets", "pass", T.secretsOk(found.scanned)) : item("secrets", "skip", T.secretsSkip),
    found.files === null ? item("exposed_files", "skip", T.filesSkip) : found.files.length ? item("exposed_files", "fail", T.filesFail(found.files.length), found.files.map((f) => `${f.path} · ${shortUrl(f.url)}`)) : item("exposed_files", "pass", T.filesOk),
    found.cors.length ? item("cors", "warn", T.corsWarn(found.cors.length), found.cors.map(shortUrl)) : item("cors", "pass", T.corsOk),
    found.cookies.length ? item("cookies", "warn", T.cookiesWarn(found.cookies.length), found.cookies.map((c) => `${c.name} (${c.missing.join(", ")})`)) : item("cookies", "pass", T.cookiesOk),
    headers === null ? item("security_headers", "skip", T.headersSkip) : headers.length ? item("security_headers", "warn", T.headersWarn(headers.length), headers) : item("security_headers", "pass", T.headersOk),
    found.sourceMaps.length ? item("source_maps", "warn", T.mapsWarn(found.sourceMaps.length), found.sourceMaps.map(shortUrl)) : item("source_maps", "pass", T.mapsOk),
  ];
}

function finish(input: BuildInput, checks: CheckItem[]): CheckResult {
  const limited = unique([...input.pages, ...input.linkResults].filter((p) => p.status === 429).map((p) => shortUrl(p.url)));
  const count = (verdict: CheckItem["verdict"]) => checks.filter((c) => c.verdict === verdict).length;
  return {
    finalUrl: input.finalUrl,
    summary: { pass: count("pass"), warn: count("warn"), fail: count("fail") },
    checks,
    pages: input.pages,
    ...(limited.length && { limited }),
    ...(input.actions && { actions: input.actions }),
    meta: { title: input.facts?.title ?? null, description: input.facts?.description ?? null, durationMs: input.durationMs },
  };
}
