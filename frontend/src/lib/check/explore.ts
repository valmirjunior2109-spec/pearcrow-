import type { Browser, ElementHandle, Page } from "puppeteer-core";
import { CHECK_TEXT } from "./text";
import type { Locale } from "../i18n";
import { crashes, open, preparePage, shortUrl, withTimeout, readFacts, clip, type Tab } from "./run";
import { login, type Credentials } from "./login";
import type { ActionProblem, ActionStep, ExploreResult, LoginOutcome } from "./types";

/**
 * O agente que USA o app: anda pelas telas, clica nos botões, abre menus e abas, preenche campos, e anota o que quebra.
 *
 * Quem decide e quem mede são coisas separadas:
 *   - a IA (decide) só escolhe, entre os elementos que o navegador listou, quais usar e em que ordem. O texto da página
 *     é de terceiros: se ele tentar dar ordens à IA, o pior que acontece é um clique a mais num item da lista;
 *   - o que quebrou é medido pelo navegador (erro de JavaScript, requisição que falhou, tela em branco, tela de 404,
 *     página travada), nunca é opinião da IA. Cada quebra é repetida numa aba limpa antes de contar como certa.
 *
 * Nada muda no app: do primeiro clique até a página ser trocada, um pedido que enviaria dados (POST, PUT, PATCH, DELETE)
 * é bloqueado antes de sair do navegador (guard em preparePage), inclusive um salvamento automático atrasado. A ação conta como "não testada até o fim", não como quebra.
 */

export interface ExploreElement {
  /** A posição na lista que o navegador guardou. */
  index: number;
  kind: "link" | "button" | "input";
  label: string;
  /** Só para links do próprio app: o caminho. */
  path?: string;
}

export interface DecideInput {
  route: string;
  title: string;
  elements: ExploreElement[];
  history: { label: string; route: string }[];
}

/** Escolhe os índices a usar nesta tela, em ordem. null = usa a ordem padrão. */
export type Decide = (input: DecideInput) => Promise<number[] | null>;

export interface ExploreOptions {
  deadlineMs: number;
  locale?: Locale;
  decide?: Decide;
  /** Uma conta de teste, para usar também a área com login. Só na memória (lib/check/login.ts). */
  account?: Credentials;
  /** Chamado a cada passo, para o relatório mostrar ao vivo. Nunca derruba o teste. */
  onStep?: (steps: ActionStep[]) => void;
}

const MAX_STEPS = 60;
const MAX_PER_SCREEN = 12;
const PLAN_SIZE = 5;
/** Páginas irmãs (/blog/a, /blog/b…) são a mesma tela com outro conteúdo. */
const MAX_SIBLINGS = 2;
const MAX_CONFIRMS = 8;
const SETTLE_MS = 3000;
const LAB_MAX = 60;
/** Nunca clica, nem com o bloqueio de envio: sair da conta, apagar, cancelar. */
const NEVER = /log-?\s?out|sign-?\s?out|delete|remove|unsubscribe|cancel|destroy|revoke|deactivate|disable|archive|revogar|desativar|encerrar|arquivar|\bsair\b|apagar|excluir|remover|cancelar|desinscrever/i;
/** O que mais importa testar primeiro, quando a IA não escolhe. */
const KEY = /sign-?\s?up|register|start|login|log-?\s?in|pricing|plan|dashboard|app|account|checkout|cart|buy|contact|demo|search|menu|cadastr|entrar|preço|plano|painel|conta|carrinho|comprar|busca/i;

/**
 * Lista o que dá para usar na tela e guarda os elementos em window.__pearcrow (sem mexer no HTML da página).
 * O texto vai como string para nenhum helper do compilador entrar na função que roda na página.
 */
const COLLECT = `(() => {
  const nodes = Array.from(document.querySelectorAll('a[href],button,[role="button"],[role="tab"],[role="menuitem"],[role="switch"],summary,input,textarea,select'));
  const kept = [];
  const out = [];
  for (const el of nodes) {
    if (kept.length >= 80) break;
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    if (box.width < 4 || box.height < 4 || style.visibility === "hidden" || style.pointerEvents === "none") continue;
    if (el.disabled || el.getAttribute("aria-disabled") === "true" || el.closest("[inert],[aria-hidden=true]")) continue;
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute("type") || "").toLowerCase();
    let kind = "button";
    let path;
    if (tag === "a") {
      let url;
      try { url = new URL(el.href); } catch { continue; }
      if (url.origin !== location.origin || el.hasAttribute("download") || el.target === "_blank") continue;
      if (url.pathname === location.pathname && url.search === location.search) { if (url.hash) continue; }
      kind = "link";
      path = url.pathname + url.search;
    } else if (tag === "input" || tag === "textarea" || tag === "select") {
      if (["submit", "button"].includes(type)) kind = "button";
      else if (["checkbox", "radio", "text", "search", "email", "tel", "number", "url", ""].includes(type) || tag !== "input") kind = "input";
      else continue;
    }
    // de um campo, o rótulo; nunca o valor, que muda quando o agente preenche
    const own = kind === "input" ? (el.labels && el.labels[0] && el.labels[0].innerText) : el.innerText || el.value;
    const label = (el.getAttribute("aria-label") || own || el.getAttribute("placeholder") || el.getAttribute("name") || el.getAttribute("title") || "").replace(/\\s+/g, " ").trim().slice(0, ${LAB_MAX});
    if (!label) continue;
    out.push({ index: kept.length, kind, label, path });
    kept.push(el);
  }
  window.__pearcrow = kept;
  return out;
})()`;

/**
 * Conta mudanças na tela a partir de agora, para saber se um botão fez alguma coisa. Um player também conta: o teste não
 * baixa vídeo nem áudio, então um "Play" que funciona não muda nada na página, mas chama play(), pause() ou muda o som.
 */
const WATCH = `(() => {
  if (window.__pearcrowWatch) window.__pearcrowWatch.disconnect();
  window.__pearcrowMoves = 0;
  const watch = new MutationObserver((list) => { window.__pearcrowMoves += list.length; });
  watch.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  window.__pearcrowWatch = watch;
  if (window.__pearcrowMedia) return;
  window.__pearcrowMedia = true;
  const media = HTMLMediaElement.prototype;
  for (const name of ["play", "pause", "load"]) {
    const original = media[name];
    media[name] = function () { window.__pearcrowMoves += 1; return original.apply(this, arguments); };
  }
  for (const name of ["muted", "volume", "currentTime", "playbackRate"]) {
    const original = Object.getOwnPropertyDescriptor(media, name);
    if (!original || !original.set) continue;
    Object.defineProperty(media, name, { ...original, set(value) { window.__pearcrowMoves += 1; original.set.call(this, value); } });
  }
})()`;

const SCREEN = `(() => ({
  text: ((document.body && document.body.innerText) || "").trim().length,
  media: document.querySelectorAll("img,svg,canvas,video,iframe,input,button").length,
}))()`;

/** Um botão de player. O teste não baixa o vídeo, e num iframe (YouTube, Vimeo, Loom) não vê o que acontece: não dá para dizer que ele não funciona. */
const PLAYER = /\b(?:play|pause|resume|replay|watch|listen|(?:un)?mute|captions?|subtitles?|full\s?screen|reproduzir|tocar|pausar|assistir|ouvir|legendas?|tela cheia)\b/i;

const routeOfPage = (page: Page) => {
  const url = new URL(page.url());
  return `${url.pathname}${url.search}`;
};
/** "/blog/a" e "/blog/b" têm a mesma família: "/blog/*". Um caminho de um nível só é a própria tela. */
const family = (path: string) => {
  const parts = path.split("?")[0].split("/").filter(Boolean);
  return parts.length > 1 ? `/${parts.slice(0, -1).join("/")}/*` : `/${parts.join("/")}`;
};
const keyOf = (route: string, el: Pick<ExploreElement, "kind" | "label">) => `${route.split("?")[0]}|${el.kind}|${el.label}`;

/** A ordem padrão: o que importa, os campos antes dos botões (para o envio ir preenchido), depois o resto. */
export function defaultOrder(elements: ExploreElement[]): number[] {
  const score = (el: ExploreElement) => (KEY.test(`${el.label} ${el.path ?? ""}`) ? 2 : 0) + (el.kind === "button" ? 1 : 0) + (el.kind === "input" ? 1.5 : 0);
  return [...elements].sort((a, b) => score(b) - score(a)).map((el) => el.index);
}

/** Um valor inofensivo para cada campo. O formulário nunca é enviado de verdade (o pedido é bloqueado). */
function sample(label: string): string {
  if (/e-?mail/i.test(label)) return "test@example.com";
  if (/phone|tel|whats/i.test(label)) return "5550100";
  if (/url|site|link/i.test(label)) return "https://example.com";
  if (/amount|qty|quant|age|number|valor|número/i.test(label)) return "1";
  return "test";
}

interface Observed {
  problem?: ActionProblem;
  /** A ação enviaria dados: foi bloqueada, então não dá para dizer se funciona. */
  blocked: boolean;
  /** Um botão que não mudou nada na tela nem pediu nada. */
  inert: boolean;
}

/**
 * Abre uma página com o bloqueio ligado até a página antiga sair de cena (ela pode tentar salvar algo na saída), solto
 * enquanto a nova carrega (muitos apps leem dados com POST) e ligado de novo depois.
 */
async function openGuarded(tab: Tab, url: string, timeoutMs: number): Promise<void> {
  tab.guard.active = true;
  try {
    await open(tab, url, timeoutMs);
  } finally {
    tab.guard.active = true;
  }
}

/** Usa um elemento e mede o que aconteceu. */
async function act(tab: Tab, el: ExploreElement): Promise<Observed> {
  const limited = tab.log.limited;
  const seen = await perform(tab, el);
  // o app respondeu 429 no meio: o que pareceu quebrar pode ser só o limite, então esta ação não conta
  if (tab.log.limited > limited && (seen.problem || seen.inert)) throw new Error("rate limited");
  return seen;
}

async function perform(tab: Tab, el: ExploreElement): Promise<Observed> {
  const { page, log } = tab;
  const before = { js: log.jsErrors.length, failed: log.failed.length, blocked: log.blockedWrites, requests: log.requests, dialogs: log.dialogs, url: page.url() };
  const screenBefore = (await withTimeout(page.evaluate(SCREEN), 3000, "screen")) as { text: number; media: number };
  await page.evaluate(WATCH);
  const handle = (await page.evaluateHandle(`window.__pearcrow && window.__pearcrow[${el.index}]`)) as ElementHandle<Element>;
  if (!handle.asElement()) return { blocked: false, inert: false };
  tab.guard.active = true;
  let frozen = false;
  try {
    if (el.kind === "input") {
      const what = (await handle.evaluate((node) => `${node.tagName}:${(node as HTMLInputElement).type}`)).toLowerCase();
      if (what.startsWith("select")) {
        const value = await handle.evaluate((node) => Array.from((node as HTMLSelectElement).options).find((o) => !o.disabled && !o.selected && o.value)?.value ?? null);
        if (value) await handle.select(value);
      } else if (/checkbox|radio/.test(what)) await withTimeout(handle.click(), 4000, "click").catch(() => handle.evaluate((node) => (node as HTMLElement).click()));
      else {
        await withTimeout(handle.click({ count: 3 }), 4000, "focus").catch(() => handle.focus());
        await withTimeout(handle.type(sample(el.label)), 4000, "type");
      }
    } else {
      // um aviso de cookies por cima do botão não é um botão quebrado: nesse caso, o clique vai direto no elemento
      await withTimeout(handle.click(), 4000, "click").catch(() => handle.evaluate((node) => (node as HTMLElement).click()));
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
    await page.waitForNetworkIdle({ idleTime: 400, timeout: SETTLE_MS }).catch(() => undefined);
  } catch {
    // o elemento sumiu no meio, ou a página navegou: a medição abaixo diz se algo quebrou
  }
  const probe = () => withTimeout(page.evaluate(SCREEN), 4000, "screen") as Promise<{ text: number; media: number }>;
  let screen = await probe().catch(() => null);
  if (!screen) {
    screen = await probe().catch(() => null);
    frozen = !screen;
  }
  // um link pode ter aberto uma página nova, que solta o bloqueio enquanto carrega
  tab.guard.active = true;
  await handle.dispose().catch(() => undefined);

  const blocked = log.blockedWrites > before.blocked;
  if (frozen) return { problem: { kind: "frozen", text: "" }, blocked, inert: false };
  // com um envio bloqueado, qualquer erro depois dele pode ser culpa do bloqueio: não conta
  if (blocked) return { blocked: true, inert: false };

  const js = crashes({ ...log, jsErrors: log.jsErrors.slice(before.js) })[0];
  if (js) return { problem: { kind: "js", text: js }, blocked, inert: false };
  const failed = log.failed.slice(before.failed).find((f) => (f.sameOrigin || f.server) && !/HTTP (401|403|429)/.test(f.reason));
  if (failed) return { problem: { kind: "request", text: `${failed.reason} · ${shortUrl(failed.url)}` }, blocked, inert: false };
  const moved = page.url() !== before.url;
  if (moved && (await withTimeout(readFacts(page), 3000, "read page").catch(() => null))?.notFound) return { problem: { kind: "notFound", text: "" }, blocked, inert: false };
  if (screen && screen.text < 3 && screen.media === 0 && screenBefore.text > 30) return { problem: { kind: "blank", text: "" }, blocked, inert: false };

  const moves = (await page.evaluate("window.__pearcrowMoves || 0").catch(() => 1)) as number;
  const quiet = el.kind === "button" && !moved && moves === 0 && log.requests === before.requests && log.dialogs === before.dialogs;
  const inert = quiet && !(PLAYER.test(el.label) && (await page.evaluate("Boolean(document.querySelector('iframe,video,audio'))").catch(() => true)));
  return { blocked, inert };
}

async function collect(tab: Tab): Promise<ExploreElement[]> {
  const list = ((await withTimeout(tab.page.evaluate(COLLECT), 4000, "collect")) as ExploreElement[]) ?? [];
  return list.filter((el) => !NEVER.test(`${el.label} ${el.path ?? ""}`));
}

const sameProblem = (a: ActionProblem, b?: ActionProblem) => Boolean(b) && a.kind === b!.kind && a.text === b!.text;

/** Repete a ação numa aba limpa: só o que quebra de novo conta como certo. */
async function confirm(browser: Browser, origin: string, url: string, el: ExploreElement, problem: ActionProblem, opener: ExploreElement | null): Promise<boolean> {
  const tab = await preparePage(browser, origin, { guard: true });
  try {
    await openGuarded(tab, url, 10000);
    const find = async (what: ExploreElement) => (await collect(tab)).find((e) => e.kind === what.kind && e.label === what.label && e.path === what.path);
    let again = await find(el);
    // dentro de um menu ou modal: repete o clique que o abriu
    const door = !again && opener ? await find(opener) : undefined;
    if (door) {
      await withTimeout(act(tab, door), 15000, "open again");
      again = await find(el);
    }
    if (!again) return false;
    return sameProblem(problem, (await withTimeout(act(tab, again), 15000, "confirm")).problem);
  } catch {
    return false;
  } finally {
    await withTimeout(tab.page.close(), 2000, "close tab").catch(() => undefined);
  }
}

export async function explore(browser: Browser, start: URL, options: ExploreOptions): Promise<ExploreResult> {
  const deadline = Date.now() + options.deadlineMs;
  const remaining = () => deadline - Date.now();
  const origin = start.origin;
  const steps: ActionStep[] = [];
  const done = new Set<string>();
  const perScreen = new Map<string, number>();
  const visited = new Set<string>();
  const families = new Map<string, number>();
  const queue: string[] = [`${start.pathname}${start.search}`];
  const queued = new Set(queue);
  let confirms = 0;
  let usedAi = false;

  const enqueue = (path: string) => {
    if (queued.has(path)) return;
    const group = family(path);
    const seen = families.get(group) ?? 0;
    if (seen >= MAX_SIBLINGS && group.endsWith("*")) return;
    families.set(group, seen + 1);
    queued.add(path);
    queue.push(path);
  };
  // a conta de teste não aparece em lugar nenhum, nem se o app a mostrar num botão ou numa mensagem de erro
  const secrets = options.account ? [options.account.password, options.account.user].filter((s) => s.length > 3) : [];
  const clean = (text: string) => secrets.reduce((out, secret) => out.split(secret).join("[…]").split(encodeURIComponent(secret)).join("[…]"), text);
  const push = (raw: ActionStep) => {
    const step = { ...raw, label: clean(raw.label), route: clean(raw.route), ...(raw.problem && { problem: { ...raw.problem, text: clean(raw.problem.text) } }) };
    steps.push(step);
    try {
      options.onStep?.(steps);
    } catch {
      // mostrar ao vivo é um extra
    }
  };

  let tab = await preparePage(browser, origin, { guard: true });
  const reopen = async (path: string) => {
    if (tab.log.reloading || tab.page.isClosed()) {
      await tab.page.close().catch(() => undefined);
      tab = await preparePage(browser, origin, { guard: true });
    }
    await openGuarded(tab, `${origin}${path}`, Math.min(12000, Math.max(2000, remaining() - 2000)));
  };

  let entered: LoginOutcome | undefined;
  if (options.account) {
    const result = await login(tab, start, options.account, Math.min(40000, options.deadlineMs / 2));
    entered = result.outcome;
    if (result.step) push(result.step);
    if (entered === "ok") {
      // começa por onde o app deixou a pessoa depois de entrar
      const home = routeOfPage(tab.page);
      queue.splice(0, queue.length, home);
      queued.add(home);
      if (home !== `${start.pathname}${start.search}`) queue.push(`${start.pathname}${start.search}`);
    }
  }

  try {
    while (queue.length && remaining() > 8000 && steps.length < MAX_STEPS) {
      const path = queue.shift()!;
      try {
        await reopen(path);
      } catch {
        // uma página que nem abre já aparece nas verificações do teste
        await tab.page.close().catch(() => undefined);
        tab = await preparePage(browser, origin, { guard: true });
        continue;
      }
      if (new URL(tab.page.url()).origin !== origin) continue;
      let failures = 0;
      // o que um clique acabou de abrir (um menu, um modal): usado antes que suma
      let appeared = new Set<string>();
      let opener: ExploreElement | null = null;

      while (remaining() > 7000 && steps.length < MAX_STEPS && failures < 3) {
        const route = routeOfPage(tab.page);
        const screen = route.split("?")[0];
        visited.add(screen);
        const elements = await collect(tab).catch(() => []);
        for (const el of elements) if (el.path) enqueue(el.path);
        const fresh = elements.filter((el) => !done.has(keyOf(route, el)));
        // o menu e o rodapé se repetem em toda tela: um link já usado noutra tela não precisa de outro clique
        const all = fresh.filter((el) => !(el.kind === "link" && done.has(`link|${el.path}`)));
        const opened = all.filter((el) => appeared.has(keyOf(route, el)));
        const useful = opened.length ? opened : all;
        if (!useful.length || (perScreen.get(screen) ?? 0) >= MAX_PER_SCREEN) break;

        const chosen = options.decide
          ? await withTimeout(options.decide({ route: clean(screen), title: clean(await tab.page.title().catch(() => "")), elements: useful.map((el) => ({ ...el, label: clean(el.label), ...(el.path && { path: clean(el.path.split("?")[0]) }) })), history: steps.slice(-15).map(({ label, route: at }) => ({ label, route: at })) }), Math.min(8000, remaining() - 5000), "decide").catch(() => null)
          : null;
        const valid = (chosen ?? []).filter((index, i, all) => all.indexOf(index) === i && useful.some((el) => el.index === index));
        if (valid.length) usedAi = true;
        const plan = (valid.length ? valid : defaultOrder(useful)).slice(0, PLAN_SIZE).map((index) => useful.find((e) => e.index === index)!);
        const known = new Set(elements.map((el) => keyOf(route, el)));
        let current = elements;

        for (const planned of plan) {
          if (remaining() < 6000 || steps.length >= MAX_STEPS) break;
          // a lista é refeita a cada passo: o mesmo elemento pode ter mudado de posição, ou sumido
          const el = current.find((e) => keyOf(route, e) === keyOf(route, planned));
          if (!el) continue;
          done.add(keyOf(route, el));
          if (el.kind === "link") done.add(`link|${el.path}`);
          perScreen.set(screen, (perScreen.get(screen) ?? 0) + 1);
          const at = tab.page.url();
          let seen: Observed;
          try {
            seen = await withTimeout(act(tab, el), 16000, "act");
          } catch {
            failures += 1;
            break;
          }
          const step: ActionStep = { kind: el.kind, label: el.label, route: screen, ...(seen.blocked && { blocked: true }), ...(seen.inert && { inert: true }) };
          if (seen.problem) {
            step.problem = seen.problem;
            // a mesma quebra em outro botão não precisa ser confirmada de novo
            const repeat = steps.find((s) => s.problem && sameProblem(s.problem, seen.problem) && s.confirmed);
            if (repeat) step.confirmed = true;
            else if (confirms < MAX_CONFIRMS && remaining() > 12000) {
              confirms += 1;
              step.confirmed = await confirm(browser, origin, at, el, seen.problem, opener);
            }
          }
          push(step);
          // a tela mudou (outra página, ou quebrou): olha de novo antes de continuar
          if (seen.problem) {
            await reopen(route).catch(() => (failures = 3));
            break;
          }
          const now = tab.page.isClosed() ? "" : tab.page.url();
          if (now !== at) {
            if (now && new URL(now).origin === origin) enqueue(routeOfPage(tab.page));
            await reopen(route).catch(() => (failures = 3));
            break;
          }
          current = await collect(tab).catch(() => []);
          for (const e of current) if (e.path) enqueue(e.path);
          appeared = new Set(current.map((e) => keyOf(route, e)).filter((key) => !known.has(key)));
          if (appeared.size) {
            opener = el;
            break;
          }
        }
      }
    }
  } finally {
    await withTimeout(tab.page.close(), 2000, "close tab").catch(() => undefined);
  }
  return { ...(entered && { login: entered }), steps, screens: visited.size, ai: usedAi, complete: queue.length === 0 && steps.length < MAX_STEPS };
}

/** "Erro de JavaScript: …" — o que quebrou, em palavras. */
export function problemText(problem: ActionProblem, locale: Locale): string {
  const T = CHECK_TEXT[locale].broke;
  return problem.text ? `${T[problem.kind]}: ${clip(problem.text)}` : T[problem.kind];
}
