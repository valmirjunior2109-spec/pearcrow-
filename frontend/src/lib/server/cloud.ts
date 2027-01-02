import { createHash, randomInt } from "node:crypto";
import type Stripe from "stripe";
import { byUrgency, CLOUD_FREE_MONTH_LIMIT, CLOUD_FREE_PROJECTS, CLOUD_ISSUE_LIMIT, CLOUD_KEY_RE, CLOUD_MONTH_LIMIT, CLOUD_PATH, CLOUD_PRICE_CENTS, CLOUD_PRODUCT, cloudSnippet, issueWhere, SOFT_CAUSES, type Area, type Cause, type CloudApp, type CloudIssue } from "@/lib/cloud";
import { redact } from "@/lib/check/redact";
import { assertPublicHost } from "@/lib/check/url";
import { FOUNDING_TERMS, PRO_PRICE } from "@/lib/founding";
import type { Locale } from "@/lib/i18n";
import { PROBE_AREAS, PROBE_AREAS_PT, PROBE_CAUSES, PROBE_CAUSES_PT } from "@/lib/probe";
import { SITE_URL } from "@/lib/site";
import type { Utm } from "@/lib/waitlist";
import { db, UUID_RE } from "./db";
import { emailOwner, escapeHtml, ownerEmail, sendEmail } from "./notify";
import { captureServer } from "./posthog";
import { hashIp, sign, verifySignature } from "./request";
import { stripe } from "./stripe";
import { emailPattern, ENDED_STATUSES } from "./subscription";

/**
 * O Pearcrow Cloud no servidor: o projeto grátis, o Pro (Stripe Checkout), as falhas que chegam dos visitantes, os alertas
 * e o painel. Um projeto (cloud_apps) pertence a uma conta (cloud_accounts), que tem o plano, o e-mail e o limite do mês.
 * Sem senha: o painel abre com um link pessoal, com uma assinatura HMAC do id do app.
 * A assinatura vai no fragmento (#t=), que o navegador nunca manda para servidor nem analytics.
 */

const TOKEN_LABEL = "cloud-app";
const FROM = () => process.env.CLOUD_FROM_EMAIL?.trim() || "Pearcrow Cloud <alerts@pearcrow.com>";
const idOf = (value: string | { id: string } | null | undefined) => (typeof value === "string" ? value : (value?.id ?? null));

/** O que é assinado: o id e a versão do link. A versão 0 assina só o id, como os links que já estavam nos e-mails. */
const linkValue = (appId: string, version: number) => (version ? `${appId}:${version}` : appId);
export const cloudToken = (appId: string, version: number) => sign(TOKEN_LABEL, linkValue(appId, version));
export const cloudDashboardUrl = (appId: string, version: number) => `${SITE_URL}${CLOUD_PATH}/app/${appId}#t=${cloudToken(appId, version)}`;

/** Só o link mais novo abre o painel: gerar outro aumenta a versão e cancela os de antes. */
export async function validCloudToken(appId: string, token: unknown): Promise<boolean> {
  if (!UUID_RE.test(appId) || typeof token !== "string" || token.length !== 32) return false;
  const app = await appRow(appId);
  return app !== null && verifySignature(TOKEN_LABEL, linkValue(appId, app.link_version), token);
}

interface AccountRow {
  id: string;
  email: string | null;
  email_verified_at: string | null;
  email_asked_at: string | null;
  email_asks: number;
  plan: CloudApp["plan"];
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  cancel_at: string | null;
  webhook_url: string | null;
  month: string;
  month_events: number;
  created_at: string;
}
interface AppRow {
  id: string;
  key: string;
  app_host: string;
  app_url: string;
  locale: Locale;
  status: CloudApp["status"];
  connected_at: string | null;
  alerts_on: boolean;
  link_version: number;
  account: AccountRow;
}
const ACCOUNT_COLUMNS = "id,email,email_verified_at,email_asked_at,email_asks,plan,stripe_customer_id,stripe_subscription_id,cancel_at,webhook_url,month,month_events,created_at";
const APP_COLUMNS = `link_version,id,key,app_host,app_url,locale,status,connected_at,alerts_on,account:cloud_accounts!inner(${ACCOUNT_COLUMNS})`;

async function appRow(id: string): Promise<AppRow | null> {
  const { data, error } = await db().from("cloud_apps").select(APP_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as unknown as AppRow | null;
}

// ---------------------------------------------------------------- os projetos

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Cria um projeto: numa conta nova, sem e-mail, ou na de quem pede. null quando a conta já está no limite do plano. */
async function addProject(account: string | null, appUrl: string, locale: Locale): Promise<string | null> {
  const { data, error } = await db().rpc("cloud_add_project", { p_account: account, p_key: newKey(), p_url: appUrl, p_host: hostOf(appUrl), p_locale: locale, p_free_projects: CLOUD_FREE_PROJECTS });
  if (error) throw error;
  return data as string | null;
}

/** O começo grátis: só o endereço do app. Devolve o painel na hora; o e-mail fica para depois. */
export async function startCloudProject(appUrl: string, locale: Locale): Promise<{ id: string; token: string }> {
  const id = await addProject(null, appUrl, locale);
  if (!id) throw new Error("cloud project not created");
  return { id, token: cloudToken(id, 0) };
}

export async function addCloudProject(appId: string, appUrl: string): Promise<{ id: string; token: string } | null> {
  const app = await appRow(appId);
  const id = app && (await addProject(app.account.id, appUrl, app.locale));
  return id ? { id, token: cloudToken(id, 0) } : null;
}

/** Quais projetos ficam ligados no plano de agora (todos no Pro, o mais antigo no grátis). */
async function syncProjects(accountId: string): Promise<void> {
  const { error } = await db().rpc("cloud_sync_projects", { p_account: accountId, p_free_projects: CLOUD_FREE_PROJECTS });
  if (error) throw error;
}

/** Apaga o projeto e tudo o que ele guardou. false no último projeto de uma assinatura: sem ele, não dá para cancelar. */
export async function deleteCloudProject(appId: string): Promise<boolean> {
  const app = await appRow(appId);
  if (!app) return false;
  const { data, error } = await db().from("cloud_apps").select("id").eq("account_id", app.account.id).neq("id", appId);
  if (error) throw error;
  const last = !data?.length;
  if (last && app.account.plan === "pro") return false;
  const { error: gone } = last ? await db().from("cloud_accounts").delete().eq("id", app.account.id).eq("plan", "free") : await db().from("cloud_apps").delete().eq("id", appId);
  if (gone) throw gone;
  if (!last) await syncProjects(app.account.id);
  return true;
}

const MAX_EMAIL_ASKS = 5;

/**
 * Salva o painel num e-mail: manda um link que confirma e abre. Até lá, nenhum alerta sai para ele. O link leva a
 * próxima versão da assinatura, então confirmar também cancela o link de quem criou o projeto.
 */
export async function askCloudEmail(appId: string, email: string): Promise<"sent" | "wait" | "confirmed" | "failed"> {
  const app = await appRow(appId);
  if (!app || app.account.email_verified_at) return "confirmed";
  const { account } = app;
  if (account.email_asks >= MAX_EMAIL_ASKS || (account.email_asked_at && Date.now() - Date.parse(account.email_asked_at) < 30_000)) return "wait";
  const asks = account.email_asks + 1;
  const { data, error } = await db()
    .from("cloud_accounts")
    .update({ email, email_asks: asks, email_asked_at: new Date().toISOString() })
    .eq("id", account.id)
    .eq("email_asks", account.email_asks)
    .is("email_verified_at", null)
    .select("id");
  if (error) throw error;
  if (!data?.length) return "wait";
  const T = MAIL[app.locale];
  const url = cloudDashboardUrl(app.id, app.link_version + asks);
  const sent = await sendEmail({
    from: FROM(),
    to: email,
    replyTo: ownerEmail(),
    subject: T.confirmSubject(app.app_host),
    text: `${T.confirm(app.app_host)}\n\n${T.confirmCta}: ${url}\n\n${T.keep}\n\n${T.confirmFoot}`,
    html: wrap(p(T.confirm(app.app_host)) + cta(T.confirmCta, url) + p(T.keep) + p(T.confirmFoot, small)),
  });
  return sent ? "sent" : "failed";
}

/** Alguém abriu o link do e-mail. "limit" quando esse e-mail já tem o seu projeto grátis. null quando o link não é o mais novo. */
export async function confirmCloudEmail(appId: string, token: unknown): Promise<"ok" | "limit" | null> {
  if (!UUID_RE.test(appId) || typeof token !== "string" || token.length !== 32) return null;
  const app = await appRow(appId);
  if (!app || app.account.email_verified_at || !app.account.email_asks) return null;
  const version = app.link_version + app.account.email_asks;
  if (!verifySignature(TOKEN_LABEL, linkValue(appId, version), token)) return null;
  const { data, error } = await db().rpc("cloud_confirm_email", { p_app: appId, p_version: version, p_free_projects: CLOUD_FREE_PROJECTS });
  if (error) throw error;
  if (data === "ok") await captureServer("cloud_email_confirmed", app.account.email ?? appId);
  return data as "ok" | "limit" | null;
}

// ---------------------------------------------------------------- a compra

function newKey(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  return `pk_${Array.from({ length: 24 }, () => chars[randomInt(chars.length)]).join("")}`;
}

/** O Pro para a conta inteira, aberto de dentro do painel. null quando a conta já é Pro. */
export async function createCloudCheckout(appId: string, utm: Utm): Promise<string | null> {
  const app = await appRow(appId);
  if (!app || app.account.plan === "pro") return null;
  const pt = app.locale === "pt";
  const metadata: Stripe.MetadataParam = { product: CLOUD_PRODUCT, cloud_account_id: app.account.id, cloud_app_id: appId, cloud_link_version: String(app.link_version), ...utm };
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: CLOUD_PRICE_CENTS,
          recurring: { interval: "month" },
          product_data: {
            name: "Pearcrow Cloud Pro",
            description: pt ? "Projetos sem limite, 90 dias de histórico e alertas na hora por e-mail, Discord, Slack ou webhook." : "Unlimited projects, 90 days of history and instant alerts by email, Discord, Slack or webhook.",
          },
        },
      },
    ],
    ...(app.account.email ? { customer_email: app.account.email } : {}),
    metadata,
    subscription_data: { metadata, description: "Pearcrow Cloud Pro" },
    ui_mode: "hosted_page",
    billing_address_collection: "auto",
    phone_number_collection: { enabled: false },
    automatic_tax: { enabled: false },
    allow_promotion_codes: false,
    payment_method_collection: "always",
    custom_text: {
      submit: {
        message: pt
          ? `${PRO_PRICE} por mês, para todos os seus projetos. Cancele sozinho quando quiser. A primeira mensalidade é reembolsável a pedido em até ${FOUNDING_TERMS.refundDays} dias.`
          : `${PRO_PRICE} a month, for all your projects. Cancel yourself anytime. Your first payment is refundable on request within ${FOUNDING_TERMS.refundDays} days.`,
      },
    },
    success_url: `${SITE_URL}${CLOUD_PATH}/app/${appId}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}${CLOUD_PATH}/app/${appId}`,
  });
  if (!session.url) throw new Error("checkout session without url");
  const { error: saved } = await db().from("cloud_accounts").update({ stripe_session_id: session.id }).eq("id", app.account.id);
  if (saved) throw saved;
  return session.url;
}

/** A conta de uma compra. Ela pode ter mudado entre abrir o pagamento e pagar, se a pessoa confirmou o e-mail no meio. */
async function accountOf(metadata: Stripe.Metadata | null): Promise<AccountRow | null> {
  // as assinaturas de antes das contas só têm o app, e a conta delas nasceu com o mesmo id
  for (const id of [metadata?.cloud_account_id, metadata?.cloud_app_id]) {
    if (!id || !UUID_RE.test(id)) continue;
    const { data, error } = await db().from("cloud_accounts").select(ACCOUNT_COLUMNS).eq("id", id).maybeSingle();
    if (error) throw error;
    if (data) return data as unknown as AccountRow;
  }
  const appId = metadata?.cloud_app_id ?? "";
  return UUID_RE.test(appId) ? ((await appRow(appId))?.account ?? null) : null;
}

/** O pagamento concluiu: a conta vira Pro. Pode rodar duas vezes (a volta do Checkout e o webhook); só a primeira manda os e-mails. */
async function activate(session: Stripe.Checkout.Session): Promise<void> {
  const account = await accountOf(session.metadata);
  const subscription = idOf(session.subscription);
  if (!account || !subscription || account.stripe_subscription_id === subscription) return;
  const paidEmail = session.customer_details?.email?.trim().toLowerCase();
  if (account.plan === "pro" && account.stripe_subscription_id) {
    // duas abas de pagamento: a segunda assinatura precisa ser cancelada e devolvida à mão
    await emailOwner({ subject: "Pearcrow Cloud: second subscription for one account", fields: [["Account", account.id], ["New subscription", subscription], ["Email", paidEmail ?? ""]], replyTo: paidEmail });
    return;
  }
  const email = account.email_verified_at ? account.email : (paidEmail ?? account.email);
  const { data, error } = await db()
    .from("cloud_accounts")
    .update({
      plan: "pro",
      email,
      email_verified_at: account.email_verified_at ?? new Date().toISOString(),
      stripe_customer_id: idOf(session.customer),
      stripe_subscription_id: subscription,
      stripe_session_id: null,
      stripe_event_at: null,
      cancel_at: null,
      pro_ended_at: null,
    })
    .eq("id", account.id)
    .or(`stripe_subscription_id.is.null,stripe_subscription_id.neq.${subscription}`)
    .select("id");
  if (error) throw error;
  if (!data?.length) return;
  // um pagamento aberto antes do plano grátis ainda tem o projeto esperando
  const { error: waiting } = await db().from("cloud_apps").update({ status: "active" }).eq("account_id", account.id).eq("status", "pending");
  if (waiting) throw waiting;
  await syncProjects(account.id);
  const app = await appRow(session.metadata?.cloud_app_id ?? "");
  if (app && email) await sendWelcome(app, email);
  await emailOwner({ subject: `New Pearcrow Cloud customer: ${app?.app_host ?? account.id}`, fields: [["App", app?.app_host ?? ""], ["Email", email ?? ""], ["Price", `${PRO_PRICE}/month`]], replyTo: email });
  await captureServer("cloud_subscription_started", email ?? account.id, { utm_source: session.metadata?.utm_source, utm_campaign: session.metadata?.utm_campaign });
}

const paid = (session: Stripe.Checkout.Session) => session.mode === "subscription" && session.status === "complete" && session.payment_status !== "unpaid" && session.metadata?.product === CLOUD_PRODUCT;

/** A volta do Checkout liga o Pro na hora e devolve a chave do painel. Vale por um dia e enquanto o link for o mesmo de quando a pessoa foi pagar. */
export async function claimCloudSession(appId: string, sessionId: unknown): Promise<string | null> {
  if (!UUID_RE.test(appId) || typeof sessionId !== "string" || !/^cs_[A-Za-z0-9_]{10,250}$/.test(sessionId)) return null;
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  if (!paid(session) || session.metadata?.cloud_app_id !== appId || Date.now() - session.created * 1000 > 86_400_000) return null;
  await activate(session);
  const app = await appRow(appId);
  return app && app.link_version === Number(session.metadata.cloud_link_version ?? 0) ? cloudToken(appId, app.link_version) : null;
}

/** Os eventos do Stripe do Cloud. false quando o evento é de outro produto. */
export async function applyCloudEvent(event: Stripe.Event): Promise<boolean> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.metadata?.product !== CLOUD_PRODUCT) return false;
      if (paid(session)) await activate(session);
      return true;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      if (sub.metadata?.product !== CLOUD_PRODUCT) return false;
      await applySubscription(sub, new Date(event.created * 1000).toISOString());
      return true;
    }
    default:
      return false;
  }
}

/** O estado da assinatura no Stripe, gravado na conta. `at` é a hora do evento: um atrasado nunca passa por cima de um mais novo. */
async function applySubscription(sub: Stripe.Subscription, at: string): Promise<void> {
  const ended = ENDED_STATUSES.includes(sub.status);
  // um cartão corrigido depois do fim ("unpaid" → "active") religa o Pro
  const live = ["active", "trialing", "past_due"].includes(sub.status);
  const cancelAt = sub.cancel_at ?? (sub.cancel_at_period_end ? (sub.items.data[0]?.current_period_end ?? null) : null);
  const { data, error } = await db()
    .from("cloud_accounts")
    .update({
      stripe_status: sub.status,
      stripe_event_at: at,
      cancel_at: cancelAt && !ended ? new Date(cancelAt * 1000).toISOString() : null,
      ...(ended ? { plan: "free", pro_ended_at: at } : live ? { plan: "pro", pro_ended_at: null } : {}),
    })
    // pela assinatura, e não pela conta: o fim de uma antiga não derruba a nova
    .eq("stripe_subscription_id", sub.id)
    .or(`stripe_event_at.is.null,stripe_event_at.lte."${at}"`)
    .select("id");
  if (error) throw error;
  if (data?.[0] && (ended || live)) await syncProjects(data[0].id as string);
}

/** O portal do Stripe (cancelar, trocar cartão, faturas), aberto de dentro do painel. */
async function cloudPortalUrl(app: AppRow): Promise<string | null> {
  if (!app.account.stripe_customer_id) return null;
  const session = await stripe().billingPortal.sessions.create({ customer: app.account.stripe_customer_id, configuration: await portalConfiguration(), return_url: `${SITE_URL}${CLOUD_PATH}/app/${app.id}` });
  return session.url;
}

let configurationId: string | null = null;
async function portalConfiguration(): Promise<string> {
  if (configurationId) return configurationId;
  const existing = await stripe().billingPortal.configurations.list({ active: true, limit: 20 });
  const ours = existing.data.find((c) => c.metadata?.product === CLOUD_PRODUCT);
  if (ours) return (configurationId = ours.id);
  const created = await stripe().billingPortal.configurations.create({
    name: "Pearcrow Cloud",
    metadata: { product: CLOUD_PRODUCT },
    business_profile: { headline: "Pearcrow Cloud", privacy_policy_url: `${SITE_URL}/privacy`, terms_of_service_url: `${SITE_URL}/terms` },
    default_return_url: SITE_URL,
    features: {
      subscription_cancel: { enabled: true, mode: "at_period_end", cancellation_reason: { enabled: true, options: ["too_expensive", "missing_features", "unused", "low_quality", "switched_service", "other"] } },
      payment_method_update: { enabled: true },
      invoice_history: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ["name"] },
    },
  });
  return (configurationId = created.id);
}

// ---------------------------------------------------------------- as falhas que chegam

const clean = (value: unknown, max: number) =>
  typeof value === "string"
    ? // o script já limpa; aqui de novo, porque qualquer um pode mandar para esta rota
      redact(value.slice(0, 2000).replace(/[\u0000-\u001f\u007f]/g, " ")).slice(0, max)
    : "";

/** O nome do arquivo muda a cada publicação (index-DkX9a2bC.js): sem a parte aleatória, o mesmo erro continua um só. */
function stableRoute(route: string): string {
  return route
    .replace(/([-._])(?=[\w-]*[\dA-Z])[\w-]{6,}(?=(?:\.[a-z]+)*\.(?:m?js|css|map|woff2?|png|jpe?g|svg|webp)$)/, "$1*")
    .replace(/\/\d+(?=\/|$)/g, "/0");
}

/** O que o botão "Testar evento agora" mostra: texto nosso, e não o que chegou. */
const TEST_EVENT = { cause: "js_crash", area: "page", method: "", route: "", status: 0, message: "Pearcrow test: your script is installed and reporting.", action: 'clicked "Test it now"', stack: "", code: "", count: 1, test: true };

export interface IngestBatch {
  key: string;
  ping: boolean;
  events: Record<string, unknown>[];
}

/** O corpo mandado pelo script, conferido campo a campo. null quando não é dele. */
export function parseBatch(raw: string): IngestBatch | null {
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!body || typeof body !== "object" || typeof body.key !== "string" || !CLOUD_KEY_RE.test(body.key)) return null;
  const events: Record<string, unknown>[] = [];
  for (const item of Array.isArray(body.events) ? body.events.slice(0, 20) : []) {
    if (!item || typeof item !== "object") continue;
    const e = item as Record<string, unknown>;
    if (typeof e.cause !== "string" || !Object.hasOwn(PROBE_CAUSES, e.cause) || typeof e.area !== "string" || !Object.hasOwn(PROBE_AREAS, e.area)) continue;
    if (e.test === true) {
      events.push({ fingerprint: "0".repeat(32), ...TEST_EVENT, page: clean(e.page, 300) });
      continue;
    }
    const event = {
      cause: e.cause,
      area: e.area,
      method: typeof e.method === "string" && /^[A-Z]{1,10}$/.test(e.method) ? e.method : "",
      route: clean(e.route, 300),
      status: Number.isInteger(e.status) && (e.status as number) >= 100 && (e.status as number) <= 599 ? (e.status as number) : 0,
      message: clean(e.message, 300),
      page: clean(e.page, 300),
      action: clean(e.action, 100),
      // uma linha por vez: a limpeza troca as quebras de linha por espaços
      stack: typeof e.stack === "string" ? e.stack.split("\n").slice(0, 4).map((line) => clean(line, 190)).join("\n") : "",
      code: typeof e.code === "string" && /^[\w.-]{1,40}$/.test(e.code) ? clean(e.code, 40) : "",
      count: Number.isInteger(e.count) ? Math.min(Math.max(e.count as number, 1), 1000) : 1,
    };
    // números diferentes na mensagem ("item 12", "item 13") são o mesmo problema
    const fingerprint = createHash("sha256").update([event.cause, event.method, stableRoute(event.route), event.status, event.message.replace(/\d+/g, "0")].join("|")).digest("hex").slice(0, 32);
    events.push({ fingerprint, ...event });
  }
  return { key: body.key, ping: body.ping === true, events };
}

/** Guarda e devolve o app quando há o que conferir para o alerta. O IP só entra num código diferente para cada problema, apagado em 30 dias. */
export async function ingest(batch: IngestBatch, ip: string, userAgent: string): Promise<string | null> {
  if (!batch.ping && !batch.events.length) return null;
  // o mesmo visitante em dois dias conta uma vez, mas não dá para seguir alguém de um problema para outro
  const visitor = (fingerprint: unknown) => hashIp(`cloud:${batch.key}:${fingerprint}:${ip}:${userAgent.slice(0, 300)}`).slice(0, 32);
  const { data, error } = await db().rpc("cloud_ingest", {
    p_key: batch.key,
    p_visitor: visitor(""),
    p_ping: batch.ping,
    p_events: batch.events.map((e) => ({ ...e, visitor: visitor(e.fingerprint) })),
    p_month_limit: CLOUD_MONTH_LIMIT,
    p_issue_limit: CLOUD_ISSUE_LIMIT,
    p_free_month_limit: CLOUD_FREE_MONTH_LIMIT,
  });
  if (error) throw error;
  return batch.events.length ? (data as string | null) : null;
}

// ---------------------------------------------------------------- os e-mails

const MAIL = {
  en: {
    confirmSubject: (host: string) => `Save your Pearcrow dashboard: ${host}`,
    confirm: (host: string) => `Open your dashboard with this link to confirm this email. From then on, we write to you when something breaks on ${host}.`,
    confirmCta: "Confirm and open my dashboard",
    confirmFoot: "Once you confirm, only this link opens the dashboard. Didn't ask for this? Ignore it: no alert is sent to an email that wasn't confirmed.",
    welcomeSubject: () => "You're on Pearcrow Cloud Pro",
    welcome: (host: string) => `Thank you for subscribing. You can now add as many projects as you want, and alerts go out as soon as something breaks. This is the install line for ${host}, if it isn't there yet: paste it as the first script inside the <head>, and publish.`,
    welcomeCheck: "To send alerts to Discord, Slack or your own webhook, open the dashboard and look for Alerts.",
    open: "Open my dashboard",
    keep: "This link opens your dashboard without a password. Keep it to yourself.",
    help: "Stuck? Reply to this email and I'll help you install it. Valmir, founder of Pearcrow",
    alertSubject: (area: Area, more: number, host: string) =>
      `A visitor hit a failure ${{ checkout: "at checkout", signup: "signing up", login: "logging in", ai: "using the AI", request: "in the app", page: "on a page" }[area]} on ${host}${more ? ` (and ${more} more)` : ""}`,
    alert: (host: string) => `Many people who hit an error never tell you. Now you know what happened on ${host}:`,
    see: "See it and copy it for my AI",
    back: "is back",
    alertFoot: "At most one alert an hour, plus one for a failed checkout or sign-up, and only for problems that are new or came back. You can turn alerts off in the dashboard.",
    alertFootFree: "On the free plan you get the first problem right away, and then at most one email a day with what is new or came back. You can turn alerts off in the dashboard.",
    hook: "Open the dashboard from the link in your email.",
    hookTest: (host: string) => `Pearcrow is connected here. Alerts from ${host} will show up like this one.`,
    linkSubject: "Your Pearcrow Cloud dashboard",
    link: "Here is the link to each dashboard for this email:",
    newLinkSubject: (host: string) => `Your new dashboard link: ${host}`,
    newLink: (host: string) => `The old links to the dashboard of ${host} no longer work. This is the new one:`,
    newLinkFoot: "If you didn't ask for a new link, someone else had the old one. They can't open your dashboard anymore.",
  },
  pt: {
    confirmSubject: (host: string) => `Salve seu painel da Pearcrow: ${host}`,
    confirm: (host: string) => `Abra seu painel por este link para confirmar este e-mail. Daí em diante, escrevemos para você quando algo quebrar em ${host}.`,
    confirmCta: "Confirmar e abrir meu painel",
    confirmFoot: "Depois de confirmar, só este link abre o painel. Não foi você que pediu? Ignore: nenhum alerta vai para um e-mail sem confirmação.",
    welcomeSubject: () => "Você está no Pearcrow Cloud Pro",
    welcome: (host: string) => `Obrigado por assinar. Agora você pode criar quantos projetos quiser, e os alertas saem assim que algo quebra. Esta é a linha de instalação de ${host}, se ela ainda não estiver lá: cole como o primeiro script dentro do <head> e publique.`,
    welcomeCheck: "Para mandar os alertas para o Discord, o Slack ou o seu webhook, abra o painel e procure Alertas.",
    open: "Abrir meu painel",
    keep: "Este link abre seu painel sem senha. Guarde só para você.",
    help: "Travou? Responda este e-mail que eu ajudo a instalar. Valmir, fundador da Pearcrow",
    alertSubject: (area: Area, more: number, host: string) =>
      `Um visitante encontrou uma falha ${{ checkout: "no pagamento", signup: "no cadastro", login: "no login", ai: "na IA", request: "no app", page: "em uma página" }[area]} em ${host}${more ? ` (e mais ${more})` : ""}`,
    alert: (host: string) => `Muita gente que encontra um erro não avisa. Agora você já sabe o que aconteceu em ${host}:`,
    see: "Ver e copiar para minha IA",
    back: "voltou",
    alertFoot: "No máximo um alerta por hora, mais um para falha no pagamento ou no cadastro, e só para problemas novos ou que voltaram. Você pode desligar os alertas no painel.",
    alertFootFree: "No plano grátis, o primeiro problema chega na hora e, depois, no máximo um e-mail por dia com o que é novo ou voltou. Você pode desligar os alertas no painel.",
    hook: "Abra o painel pelo link do seu e-mail.",
    hookTest: (host: string) => `A Pearcrow está conectada aqui. Os alertas de ${host} vão aparecer assim.`,
    linkSubject: "Seu painel do Pearcrow Cloud",
    link: "Aqui está o link de cada painel deste e-mail:",
    newLinkSubject: (host: string) => `Seu novo link do painel: ${host}`,
    newLink: (host: string) => `Os links antigos do painel de ${host} não funcionam mais. Este é o novo:`,
    newLinkFoot: "Se você não pediu um link novo, outra pessoa tinha o antigo. Ela não consegue mais abrir seu painel.",
  },
} satisfies Record<Locale, unknown>;

const wrap = (inner: string) => `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.5;color:#15171C;max-width:560px">${inner}</div>`;
const p = (text: string, style = "") => `<p${style ? ` style="${style}"` : ""}>${escapeHtml(text)}</p>`;
const cta = (label: string, href: string) => `<p><a href="${escapeHtml(href)}" style="display:inline-block;background:#15171C;color:#FFFFFF;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">${escapeHtml(label)}</a></p>`;
const small = "font-size:13px;color:#555B57";

async function sendWelcome(app: AppRow, email: string): Promise<boolean> {
  const T = MAIL[app.locale];
  const url = cloudDashboardUrl(app.id, app.link_version);
  const snippet = cloudSnippet(app.key);
  return sendEmail({
    from: FROM(),
    to: email,
    replyTo: ownerEmail(),
    idempotencyKey: `cloud-pro-${app.account.id}`,
    subject: T.welcomeSubject(),
    text: `${T.welcome(app.app_host)}\n\n${snippet}\n\n${T.welcomeCheck}\n\n${T.open}: ${url}\n${T.keep}\n\n${T.help}`,
    html: wrap(
      p(T.welcome(app.app_host)) +
        `<p style="font-family:Menlo,Consolas,monospace;font-size:13px;background:#F1F5E6;border-radius:8px;padding:12px;word-break:break-all">${escapeHtml(snippet)}</p>` +
        p(T.welcomeCheck) +
        cta(T.open, url) +
        p(T.keep, small) +
        p(T.help),
    ),
  });
}

interface AlertRow {
  id: string;
  cause: Cause;
  area: Area;
  method: string;
  route: string;
  status: number;
  reopened_at: string | null;
}

/** O assunto fala do que mais importa: uma falha no pagamento vem antes de uma página quebrada. */
export function alertSubject(locale: Locale, issues: Pick<AlertRow, "cause" | "area">[], host: string): string {
  return MAIL[locale].alertSubject(byUrgency(issues)[0].area, issues.length - 1, host);
}

/** Manda o alerta dos problemas novos, se houver. O banco garante o ritmo de cada plano e nunca o mesmo problema duas vezes. `daily` é a vez do plano grátis. */
export async function sendCloudAlerts(appId: string, daily = false): Promise<number> {
  const { data, error } = await db().rpc("cloud_claim_alerts", { p_app: appId, p_soft: SOFT_CAUSES, p_daily: daily });
  if (error) throw error;
  const issues = byUrgency((data ?? []) as AlertRow[]);
  if (!issues.length) return 0;
  const app = await appRow(appId);
  if (!app?.account.email) return 0;
  const pro = app.account.plan === "pro";
  const foot = pro ? MAIL[app.locale].alertFoot : MAIL[app.locale].alertFootFree;
  const T = MAIL[app.locale];
  const causes = app.locale === "pt" ? PROBE_CAUSES_PT : PROBE_CAUSES;
  const areas = app.locale === "pt" ? PROBE_AREAS_PT : PROBE_AREAS;
  const url = cloudDashboardUrl(app.id, app.link_version);
  const lines = issues.slice(0, 10).map((i) => ({ title: `${areas[i.area]}: ${causes[i.cause].title}${i.reopened_at ? ` (${T.back})` : ""}`, where: i.route ? issueWhere(i) : "", why: causes[i.cause].why }));
  const subject = alertSubject(app.locale, issues, app.app_host);
  const mail = sendEmail({
    from: FROM(),
    to: app.account.email,
    replyTo: ownerEmail(),
    subject,
    text: `${T.alert(app.app_host)}\n\n${lines.map((l) => `- ${l.title}${l.where ? `\n  ${l.where}` : ""}\n  ${l.why}`).join("\n")}\n\n${T.see}: ${url}\n\n${foot}`,
    html: wrap(
      p(T.alert(app.app_host)) +
        lines.map((l) => `<p><strong style="color:#B8200F">${escapeHtml(l.title)}</strong>${l.where ? `<br><span style="font-family:Menlo,Consolas,monospace;font-size:13px;word-break:break-all">${escapeHtml(l.where)}</span>` : ""}<br>${escapeHtml(l.why)}</p>`).join("") +
        cta(T.see, url) +
        p(foot, small),
    ),
  });
  const hook =
    pro && app.account.webhook_url
      ? sendCloudWebhook(app.account.webhook_url, {
          event: "issues",
          app: app.app_host,
          title: subject,
          lines: lines.map((l) => ({ text: l.title, code: l.where })),
          foot: T.hook,
          issues: issues.map((i) => ({ id: i.id, cause: i.cause, area: i.area, method: i.method, route: i.route, status: i.status, cameBack: Boolean(i.reopened_at) })),
        })
      : Promise.resolve(false);
  // um canal que falhou não repete o alerta no que funcionou
  if (!(await Promise.all([mail, hook])).includes(true)) {
    const { error: release } = await db().rpc("cloud_release_alerts", { p_app: appId, p_issues: issues.map((i) => i.id) });
    if (release) throw release;
    return 0;
  }
  return issues.length;
}

interface HookAlert {
  event: "issues" | "test";
  app: string;
  title: string;
  lines: { text: string; code: string }[];
  foot: string;
  issues: Record<string, unknown>[];
}

/** O corpo de cada serviço. As rotas vêm do navegador de visitantes: nada nelas pode chamar pessoas ou virar link no canal. */
export function webhookBody(url: string, alert: HookAlert): unknown {
  const host = new URL(url).hostname;
  const plain = (text: string) => text.replace(/[`<>@|*_~[\]]/g, " ");
  if (host === "discord.com" || host === "discordapp.com") {
    const content = [`**${plain(alert.title)}**`, ...alert.lines.map((l) => `- ${plain(l.text)}${l.code ? `: \`${plain(l.code)}\`` : ""}`), alert.foot].join("\n");
    return { content: content.slice(0, 1900), allowed_mentions: { parse: [] } };
  }
  if (host === "hooks.slack.com") {
    const safe = (text: string) => plain(text).replace(/&/g, "&amp;");
    return { text: [`*${safe(alert.title)}*`, ...alert.lines.map((l) => `• ${safe(l.text)}${l.code ? `: \`${safe(l.code)}\`` : ""}`), safe(alert.foot)].join("\n") };
  }
  return { event: alert.event, app: alert.app, title: alert.title, issues: alert.issues };
}

/** Um endereço https público, sem porta nem senha. null no resto. */
export function cleanWebhookUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 500) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && !url.port && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

/** Confere o destino a cada envio: um domínio pode passar a apontar para uma rede interna depois de salvo. Não segue redirecionamento. */
async function sendCloudWebhook(url: string, alert: HookAlert): Promise<boolean> {
  try {
    await assertPublicHost(new URL(url));
    const response = await fetch(url, { method: "POST", redirect: "manual", headers: { "content-type": "application/json" }, body: JSON.stringify(webhookBody(url, alert)), signal: AbortSignal.timeout(5000) });
    return response.ok;
  } catch {
    return false;
  }
}

/** Só no Pro. Guarda depois que uma mensagem de teste chegou. */
export async function setCloudWebhook(appId: string, value: unknown): Promise<"ok" | "plan" | "invalid" | "failed"> {
  const app = await appRow(appId);
  if (!app || app.account.plan !== "pro") return "plan";
  const url = value === null ? null : cleanWebhookUrl(value);
  if (value !== null && !url) return "invalid";
  if (url && !(await sendCloudWebhook(url, { event: "test", app: app.app_host, title: MAIL[app.locale].hookTest(app.app_host), lines: [], foot: "", issues: [] }))) return "failed";
  const { error } = await db().from("cloud_accounts").update({ webhook_url: url }).eq("id", app.account.id);
  if (error) throw error;
  return "ok";
}

/** "Perdi meu link": manda os painéis deste e-mail para ele mesmo. Não diz a quem pediu se o e-mail é cliente. */
export async function emailCloudLinks(email: string, locale: Locale): Promise<void> {
  const { data, error } = await db()
    .from("cloud_apps")
    .select("id,app_host,link_version,account:cloud_accounts!inner(email)")
    .ilike("account.email", emailPattern(email))
    .not("account.email_verified_at", "is", null)
    .neq("status", "pending")
    .limit(50);
  if (error) throw error;
  if (!data?.length) return;
  const T = MAIL[locale];
  const links = data.map((app) => ({ host: app.app_host as string, url: cloudDashboardUrl(app.id as string, app.link_version as number) }));
  await sendEmail({
    from: FROM(),
    to: email,
    replyTo: ownerEmail(),
    subject: T.linkSubject,
    text: `${T.link}\n\n${links.map((l) => `${l.host}: ${l.url}`).join("\n")}\n\n${T.keep}`,
    html: wrap(p(T.link) + links.map((l) => cta(l.host, l.url)).join("") + p(T.keep, small)),
  });
}

/**
 * Cancela os links de todos os projetos da conta (um abre os outros) e manda os novos para o e-mail dela. Os novos nunca
 * voltam para quem pediu: o pedido pode vir de quem achou o link antigo. false quando o e-mail não saiu (o "perdi meu
 * link" resolve); null quando não há e-mail confirmado para onde mandar, e aí nada muda.
 */
export async function rotateCloudLink(appId: string): Promise<boolean | null> {
  const app = await appRow(appId);
  const email = app?.account.email_verified_at ? app.account.email : null;
  if (!app || !email) return null;
  const { data: rows, error: read } = await db().from("cloud_apps").select("id,app_host,link_version").eq("account_id", app.account.id).neq("status", "pending");
  if (read) throw read;
  const links: { host: string; url: string }[] = [];
  for (const row of rows ?? []) {
    const version = (row.link_version as number) + 1;
    const { data, error } = await db().from("cloud_apps").update({ link_version: version }).eq("id", row.id).eq("link_version", row.link_version).select("id");
    if (error) throw error;
    // sem resposta, outro clique chegou antes e já mandou o link novo deste
    if (data?.length) links.push({ host: row.app_host as string, url: cloudDashboardUrl(row.id as string, version) });
  }
  if (!links.length) return true;
  const T = MAIL[app.locale];
  return sendEmail({
    from: FROM(),
    to: email,
    replyTo: ownerEmail(),
    subject: T.newLinkSubject(app.app_host),
    text: `${T.newLink(links.map((l) => l.host).join(", "))}\n\n${links.map((l) => `${l.host}: ${l.url}`).join("\n")}\n\n${T.keep} ${T.newLinkFoot}`,
    html: wrap(p(T.newLink(links.map((l) => l.host).join(", "))) + links.map((l) => cta(links.length > 1 ? l.host : T.open, l.url)).join("") + p(`${T.keep} ${T.newLinkFoot}`, small)),
  });
}

// ---------------------------------------------------------------- o painel

export async function cloudDashboard(appId: string): Promise<{ app: CloudApp; issues: CloudIssue[] } | null> {
  const [row, issues] = await Promise.all([appRow(appId), db().rpc("cloud_dashboard", { p_app: appId })]);
  if (issues.error) throw issues.error;
  if (!row || row.status === "pending") return null;
  const { account } = row;
  const projects = await db().from("cloud_apps").select("id,app_host,status,link_version").eq("account_id", account.id).neq("status", "pending").order("created_at").limit(200);
  if (projects.error) throw projects.error;
  const thisMonth = account.month.slice(0, 7) === new Date().toISOString().slice(0, 7);
  return {
    app: {
      id: row.id,
      key: row.key,
      host: row.app_host,
      url: row.app_url,
      email: account.email,
      emailConfirmed: Boolean(account.email_verified_at),
      deletedAt: account.email_verified_at ? null : new Date(Date.parse(account.created_at) + 7 * 86_400_000).toISOString(),
      plan: account.plan,
      locale: row.locale,
      status: row.status,
      connectedAt: row.connected_at,
      cancelAt: account.cancel_at,
      alertsOn: row.alerts_on,
      monthEvents: thisMonth ? account.month_events : 0,
      webhookHost: account.webhook_url ? new URL(account.webhook_url).hostname : null,
      projects: projects.data.map((p) => ({ id: p.id as string, host: p.app_host as string, status: p.status as CloudApp["status"], token: cloudToken(p.id as string, p.link_version as number) })),
    },
    issues: ((issues.data ?? []) as CloudIssue[]).filter((i) => Object.hasOwn(PROBE_CAUSES, i.cause)),
  };
}

export async function resolveIssue(appId: string, issueId: string, resolved: boolean): Promise<void> {
  // reabrir à mão não manda alerta: a pessoa já está olhando para ele
  const { error } = await db().from("cloud_issues").update({ resolved_at: resolved ? new Date().toISOString() : null }).eq("app_id", appId).eq("id", issueId);
  if (error) throw error;
}

export async function setCloudAlerts(appId: string, on: boolean): Promise<void> {
  const { error } = await db().from("cloud_apps").update({ alerts_on: on }).eq("id", appId);
  if (error) throw error;
}

export async function cloudPortalFor(appId: string): Promise<string | null> {
  const app = await appRow(appId);
  return app ? cloudPortalUrl(app) : null;
}

/**
 * Confere com o Stripe, para nenhum aviso perdido do webhook deixar alguém pago sem painel ou um cancelado recebendo.
 * Um erro num app não para os outros.
 */
async function reconcile(): Promise<void> {
  const { data, error } = await db()
    .from("cloud_accounts")
    .select("id,plan,stripe_session_id,stripe_subscription_id")
    .or("stripe_session_id.not.is.null,and(plan.eq.pro,stripe_subscription_id.not.is.null)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  for (const account of data ?? []) {
    try {
      if (account.stripe_session_id) {
        const session = await stripe().checkout.sessions.retrieve(account.stripe_session_id as string);
        if (paid(session)) await activate(session);
        if (session.status !== "open") await db().from("cloud_accounts").update({ stripe_session_id: null }).eq("id", account.id).eq("stripe_session_id", account.stripe_session_id);
      }
      if (account.plan === "pro" && account.stripe_subscription_id) {
        await applySubscription(await stripe().subscriptions.retrieve(account.stripe_subscription_id as string), new Date().toISOString());
      }
    } catch (err) {
      console.error("cloud reconcile failed", account.id, err);
    }
  }
}

/** Uma vez por dia: confere as assinaturas, apaga o que venceu e manda os alertas que ficaram esperando (os do plano grátis só saem aqui). */
export async function cloudDaily(): Promise<{ alerted: number }> {
  await reconcile();
  const { error } = await db().rpc("cloud_cleanup");
  if (error) throw error;
  const { data, error: pending } = await db().from("cloud_issues").select("app_id").is("alerted_at", null).is("resolved_at", null).eq("is_test", false).order("last_seen", { ascending: false }).limit(500);
  if (pending) throw pending;
  let alerted = 0;
  for (const id of new Set((data ?? []).map((r) => r.app_id as string))) alerted += await sendCloudAlerts(id, true);
  return { alerted };
}
