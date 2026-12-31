import type { ElementHandle, Page } from "puppeteer-core";
import { crashes, open, shortUrl, withTimeout, type Tab } from "./run";
import type { ActionStep, LoginOutcome } from "./types";

/**
 * Entra no app com a conta de teste que a pessoa informou, para o agente usar também a área com login.
 *   - a conta só existe na memória deste teste: nunca vai para o banco, para o log, para a IA nem para o relatório;
 *   - a senha só é digitada numa página do próprio app, por HTTPS (nunca num login de terceiros como Google ou Auth0);
 *   - uma tentativa só: nada de tentar de novo nem de adivinhar;
 *   - CAPTCHA, código por e-mail e login social não são contornados: o teste segue só na parte pública.
 */

export interface Credentials {
  user: string;
  password: string;
}

const LOGIN = /log-?\s?in\b|sign-?\s?in\b|^entrar$|^acessar$|fazer login|\/(?:login|signin|sign-in|auth|entrar)\b/i;
const PATHS = ["/login", "/signin", "/sign-in", "/auth", "/entrar"];

const FIND = `(() => {
  const visible = (el) => { const b = el.getBoundingClientRect(); return b.width > 3 && b.height > 3 && getComputedStyle(el).visibility !== "hidden" && !el.disabled; };
  const pass = Array.from(document.querySelectorAll('input[type="password"]')).filter(visible);
  const scope = (pass[0] && pass[0].form) || document;
  const users = Array.from(scope.querySelectorAll('input[type="email"],input[type="text"],input[type="tel"],input:not([type])')).filter(visible);
  const user = users.find((el) => /mail|user|login|usu/i.test([el.type, el.name, el.id, el.placeholder, el.autocomplete].join(" "))) || (pass.length ? users[0] : null);
  const form = (pass[0] || user || {}).form;
  const submit = form && Array.from(form.querySelectorAll('button,input[type="submit"]')).filter(visible).find((el) => el.type === "submit");
  window.__pearcrowLogin = [user || null, pass[0] || null, submit || null];
  return {
    user: Boolean(user),
    pass: pass.length === 1,
    signup: pass.length > 1,
    captcha: Boolean(document.querySelector('iframe[src*="recaptcha/api2/anchor"],iframe[src*="hcaptcha"],iframe[src*="challenges.cloudflare"],.g-recaptcha,.h-captcha,.cf-turnstile')),
  };
})()`;

interface Found {
  user: boolean;
  pass: boolean;
  signup: boolean;
  captcha: boolean;
}

const find = (page: Page) => withTimeout(page.evaluate(FIND), 4000, "find login") as Promise<Found>;

async function part(page: Page, index: number): Promise<ElementHandle<Element> | null> {
  return ((await page.evaluateHandle(`window.__pearcrowLogin[${index}]`)) as ElementHandle<Element>).asElement() as ElementHandle<Element> | null;
}

async function fill(page: Page, index: number, value: string): Promise<void> {
  const field = await part(page, index);
  if (!field) throw new Error("field gone");
  await withTimeout(field.click({ count: 3 }), 4000, "focus").catch(() => field.focus());
  await withTimeout(field.type(value), 8000, "type");
}

async function send(page: Page): Promise<void> {
  const button = await part(page, 2);
  if (button) await withTimeout(button.click(), 4000, "submit").catch(() => page.keyboard.press("Enter"));
  else await page.keyboard.press("Enter");
}

/** Procura o formulário de login: na página colada, nos links dela e nos endereços mais comuns. */
async function reachForm(tab: Tab, origin: string, start: string, remaining: () => number): Promise<Found | null> {
  const { page } = tab;
  const queue = [start];
  for (let i = 0; i < queue.length && i < 6 && remaining() > 12000; i++) {
    try {
      const { status } = await open(tab, queue[i], Math.min(12000, remaining() - 8000));
      if (status !== null && status >= 400) continue;
    } catch {
      continue;
    }
    if (new URL(page.url()).origin !== origin) continue;
    let found = await find(page).catch(() => null);
    if (found && (found.pass || (i > 0 && found.user && !found.signup))) return found;
    if (i === 0) {
      const links = (await page.evaluate(`Array.from(document.querySelectorAll("a[href]")).map((a) => ({ href: a.href, text: (a.textContent || "").trim().slice(0, 40) }))`)) as { href: string; text: string }[];
      for (const link of links) {
        try {
          const url = new URL(link.href);
          if (url.origin === origin && (LOGIN.test(link.text) || LOGIN.test(url.pathname)) && !queue.includes(url.href)) queue.push(url.href);
        } catch {
          // link inválido
        }
      }
      // o login pode abrir num modal, por um botão
      const opened = await page.evaluate(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(log ?in|sign ?in|entrar|acessar|fazer login)$/i.test((el.innerText || "").trim())); if (b) b.click(); return Boolean(b); })()`);
      if (opened) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        if (new URL(page.url()).origin === origin) {
          found = await find(page).catch(() => null);
          if (found?.pass || (found?.user && !found.signup)) return found;
        }
      }
      for (const path of PATHS) if (!queue.includes(`${origin}${path}`)) queue.push(`${origin}${path}`);
    }
  }
  return null;
}

export async function login(tab: Tab, start: URL, who: Credentials, deadlineMs: number): Promise<{ outcome: LoginOutcome; step?: ActionStep }> {
  const { page, log } = tab;
  const deadline = Date.now() + deadlineMs;
  const remaining = () => deadline - Date.now();
  try {
    let form = await reachForm(tab, start.origin, start.href, remaining);
    if (!form) return { outcome: "not_found" };
    if (form.captcha) return { outcome: "captcha" };
    const at = new URL(page.url());
    if (at.protocol !== "https:" && !isTestHost(at)) return { outcome: "not_found" };
    const before = { failed: log.failed.length, js: log.jsErrors.length };

    if (form.user) await fill(page, 0, who.user);
    if (!form.pass) {
      // em duas etapas: primeiro o e-mail, depois a senha
      await send(page);
      for (let i = 0; i < 12 && !form.pass; i++) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        form = await find(page).catch(() => form!);
      }
      if (!form.pass || new URL(page.url()).origin !== start.origin) return { outcome: "not_found" };
    }
    await fill(page, 1, who.password);
    await send(page);

    let inside = false;
    while (!inside && remaining() > 0) {
      await new Promise((resolve) => setTimeout(resolve, 700));
      const now = await find(page).catch(() => null);
      inside = Boolean(now) && !now!.pass && !now!.signup && new URL(page.url()).origin === start.origin;
    }
    if (inside) {
      await page.waitForNetworkIdle({ idleTime: 500, timeout: 4000 }).catch(() => undefined);
      return { outcome: "ok" };
    }
    // um 500 ou um crash no próprio login é uma quebra; senha recusada (400, 401, 422) não é
    const failed = log.failed.slice(before.failed).find((f) => f.server);
    const js = crashes({ ...log, jsErrors: log.jsErrors.slice(before.js) })[0];
    const problem = failed ? { kind: "request" as const, text: `${failed.reason} · ${shortUrl(failed.url)}` } : js ? { kind: "js" as const, text: js } : undefined;
    return { outcome: "rejected", ...(problem && { step: { kind: "button", label: "Login", route: at.pathname, problem, confirmed: false } }) };
  } catch {
    return { outcome: "not_found" };
  }
}

/** Domínio .test: só existe em testes locais. */
const isTestHost = (url: URL) => url.hostname.endsWith(".test");
