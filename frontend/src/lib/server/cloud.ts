import { createHash, randomInt } from "node:crypto";
import type Stripe from "stripe";
import { CLOUD_ISSUE_LIMIT, CLOUD_KEY_RE, CLOUD_MONTH_LIMIT, CLOUD_PATH, CLOUD_PRICE_CENTS, CLOUD_PRODUCT, CLOUD_TRIAL_DAYS, cloudSnippet, issueWhere, SOFT_CAUSES, type Area, type Cause, type CloudApp, type CloudIssue } from "@/lib/cloud";
import { redact } from "@/lib/check/redact";
import { FOUNDING_TERMS, PRO_PRICE } from "@/lib/founding";
import { localePath, type Locale } from "@/lib/i18n";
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
 * O Pearcrow Cloud no servidor: a compra (Stripe Checkout), as falhas que chegam dos visitantes, os alertas e o painel.
 * Sem conta nem senha: o painel abre com um link pessoal, mandado por e-mail, com uma assinatura HMAC do id do app.
 * A assinatura vai no fragmento (#t=), que o navegador nunca manda para servidor nem analytics.
 */

const TOKEN_LABEL = "cloud-app";
const FROM = () => process.env.CLOUD_FROM_EMAIL?.trim() || "Pearcrow Cloud <alerts@pearcrow.com>";
const idOf = (value: string | { id: string } | null | undefined) => (typeof value === "string" ? value : (value?.id ?? null));

export const cloudToken = (appId: string) => sign(TOKEN_LABEL, appId);
export const validCloudToken = (appId: string, token: unknown) => UUID_RE.test(appId) && verifySignature(TOKEN_LABEL, appId, token);
export const cloudDashboardUrl = (appId: string) => `${SITE_URL}${CLOUD_PATH}/app/${appId}#t=${cloudToken(appId)}`;

interface AppRow {
  id: string;
  key: string;
  app_host: string;
  email: string;
  locale: Locale;
  status: CloudApp["status"];
  connected_at: string | null;
  cancel_at: string | null;
  alerts_on: boolean;
  month_events: number;
  month: string;
  stripe_customer_id: string | null;
}
const APP_COLUMNS = "id,key,app_host,email,locale,status,connected_at,cancel_at,alerts_on,month_events,month,stripe_customer_id";

async function appRow(id: string): Promise<AppRow | null> {
  const { data, error } = await db().from("cloud_apps").select(APP_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as AppRow | null;
}

// ---------------------------------------------------------------- a compra

function newKey(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  return `pk_${Array.from({ length: 24 }, () => chars[randomInt(chars.length)]).join("")}`;
}

/** Os dias grátis valem uma vez por app e uma vez por e-mail: quem já assinou paga na hora. */
async function trialDays(email: string, host: string): Promise<number> {
  const used = () => db().from("cloud_apps").select("id").neq("status", "pending").limit(1);
  const found = await Promise.all([used().eq("app_host", host), used().ilike("email", emailPattern(email))]);
  for (const { error } of found) if (error) throw error;
  return found.some(({ data }) => data?.length) ? 0 : CLOUD_TRIAL_DAYS;
}

export async function createCloudCheckout(input: { email: string; appUrl: string; locale: Locale; utm: Utm }): Promise<string> {
  const pt = input.locale === "pt";
  const host = new URL(input.appUrl).hostname.replace(/^www\./, "");
  const trial = await trialDays(input.email, host);
  const { data, error } = await db().from("cloud_apps").insert({ key: newKey(), app_url: input.appUrl, app_host: host, email: input.email, locale: input.locale }).select("id").single();
  if (error) throw error;
  const appId = data.id as string;
  const metadata: Stripe.MetadataParam = { product: CLOUD_PRODUCT, cloud_app_id: appId, ...input.utm };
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
            name: "Pearcrow Cloud",
            description: pt ? `As falhas de todos os visitantes de ${host}, com histórico e alertas por e-mail.` : `The failures of every visitor of ${host}, with history and email alerts.`,
          },
        },
      },
    ],
    customer_email: input.email,
    metadata,
    subscription_data: { metadata, description: `Pearcrow Cloud for ${host}`, ...(trial ? { trial_period_days: trial } : {}) },
    ui_mode: "hosted_page",
    billing_address_collection: "auto",
    phone_number_collection: { enabled: false },
    automatic_tax: { enabled: false },
    allow_promotion_codes: false,
    payment_method_collection: "always",
    custom_text: {
      submit: {
        message: pt
          ? `${trial ? `${trial} dias grátis, depois ` : ""}${PRO_PRICE} por mês, para um app. Cancele sozinho quando quiser. A primeira mensalidade é reembolsável a pedido em até ${FOUNDING_TERMS.refundDays} dias.`
          : `${trial ? `${trial} days free, then ` : ""}${PRO_PRICE} a month, for one app. Cancel yourself anytime. Your first payment is refundable on request within ${FOUNDING_TERMS.refundDays} days.`,
      },
    },
    success_url: `${SITE_URL}${CLOUD_PATH}/app/${appId}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}${localePath(input.locale, CLOUD_PATH)}`,
  });
  if (!session.url) throw new Error("checkout session without url");
  const { error: saved } = await db().from("cloud_apps").update({ stripe_session_id: session.id }).eq("id", appId);
  if (saved) throw saved;
  return session.url;
}

/** O pagamento concluiu: liga o app. Pode rodar duas vezes (a volta do Checkout e o webhook); só a primeira manda os e-mails. */
async function activate(session: Stripe.Checkout.Session): Promise<void> {
  const appId = session.metadata?.cloud_app_id ?? "";
  if (!UUID_RE.test(appId)) return;
  const email = session.customer_details?.email?.trim().toLowerCase();
  const { data, error } = await db()
    .from("cloud_apps")
    .update({ status: "active", stripe_customer_id: idOf(session.customer), stripe_subscription_id: idOf(session.subscription), ...(email ? { email } : {}) })
    .eq("id", appId)
    .eq("status", "pending")
    .select(APP_COLUMNS);
  if (error) throw error;
  const app = data?.[0] as AppRow | undefined;
  if (!app) return;
  await sendWelcome(app);
  await emailOwner({ subject: `New Pearcrow Cloud customer: ${app.app_host}`, fields: [["App", app.app_host], ["Email", app.email], ["Price", `${PRO_PRICE}/month${session.payment_status === "no_payment_required" ? `, after ${CLOUD_TRIAL_DAYS} free days` : ""}`]], replyTo: app.email });
  await captureServer("cloud_subscription_started", app.email, { utm_source: session.metadata?.utm_source, utm_campaign: session.metadata?.utm_campaign });
}

const paid = (session: Stripe.Checkout.Session) => session.mode === "subscription" && session.status === "complete" && session.payment_status !== "unpaid" && session.metadata?.product === CLOUD_PRODUCT;

/** A volta do Checkout troca a sessão paga pela chave do painel. Vale por um dia; depois, o link do e-mail. */
export async function claimCloudSession(appId: string, sessionId: unknown): Promise<string | null> {
  if (!UUID_RE.test(appId) || typeof sessionId !== "string" || !/^cs_[A-Za-z0-9_]{10,250}$/.test(sessionId)) return null;
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  if (!paid(session) || session.metadata?.cloud_app_id !== appId || Date.now() - session.created * 1000 > 86_400_000) return null;
  await activate(session);
  return cloudToken(appId);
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
      const appId = sub.metadata.cloud_app_id ?? "";
      if (!UUID_RE.test(appId)) return true;
      await applySubscription(appId, sub, new Date(event.created * 1000).toISOString());
      return true;
    }
    default:
      return false;
  }
}

/** O estado da assinatura no Stripe, gravado no app. `at` é a hora do evento: um atrasado nunca passa por cima de um mais novo. */
async function applySubscription(appId: string, sub: Stripe.Subscription, at: string): Promise<void> {
  const ended = ENDED_STATUSES.includes(sub.status);
  const live = ["active", "trialing", "past_due"].includes(sub.status);
  const cancelAt = sub.cancel_at ?? (sub.cancel_at_period_end ? (sub.items.data[0]?.current_period_end ?? null) : null);
  const { error } = await db()
    .from("cloud_apps")
    .update({
      stripe_status: sub.status,
      stripe_event_at: at,
      cancel_at: cancelAt ? new Date(cancelAt * 1000).toISOString() : null,
      ...(ended ? { status: "ended", ended_at: at } : live ? { ended_at: null } : {}),
    })
    .eq("id", appId)
    .or(`stripe_event_at.is.null,stripe_event_at.lte."${at}"`);
  if (error) throw error;
  // um cartão corrigido depois do fim ("unpaid" → "active") religa o app
  if (live) {
    const { error: revive } = await db().from("cloud_apps").update({ status: "active" }).eq("id", appId).eq("status", "ended").eq("stripe_status", sub.status);
    if (revive) throw revive;
  }
}

/** O portal do Stripe (cancelar, trocar cartão, faturas), aberto de dentro do painel. */
export async function cloudPortalUrl(app: Pick<AppRow, "id" | "stripe_customer_id">): Promise<string | null> {
  if (!app.stripe_customer_id) return null;
  const session = await stripe().billingPortal.sessions.create({ customer: app.stripe_customer_id, configuration: await portalConfiguration(), return_url: `${SITE_URL}${CLOUD_PATH}/app/${app.id}` });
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
    const event = {
      cause: e.cause,
      area: e.area,
      method: typeof e.method === "string" && /^[A-Z]{1,10}$/.test(e.method) ? e.method : "",
      route: clean(e.route, 300),
      status: Number.isInteger(e.status) && (e.status as number) >= 100 && (e.status as number) <= 599 ? (e.status as number) : 0,
      message: clean(e.message, 300),
      page: clean(e.page, 300),
      count: Number.isInteger(e.count) ? Math.min(Math.max(e.count as number, 1), 1000) : 1,
    };
    // números diferentes na mensagem ("item 12", "item 13") são o mesmo problema
    const fingerprint = createHash("sha256").update([event.cause, event.method, event.route, event.status, event.message.replace(/\d+/g, "0")].join("|")).digest("hex").slice(0, 32);
    events.push({ fingerprint, ...event });
  }
  return { key: body.key, ping: body.ping === true, events };
}

/** Guarda e devolve o app quando há o que conferir para o alerta. O IP só entra num código que muda todo dia. */
export async function ingest(batch: IngestBatch, ip: string, userAgent: string): Promise<string | null> {
  if (!batch.ping && !batch.events.length) return null;
  const day = new Date().toISOString().slice(0, 10);
  const { data, error } = await db().rpc("cloud_ingest", {
    p_key: batch.key,
    p_visitor: hashIp(`cloud:${batch.key}:${day}:${ip}:${userAgent.slice(0, 300)}`).slice(0, 32),
    p_ping: batch.ping,
    p_events: batch.events,
    p_month_limit: CLOUD_MONTH_LIMIT,
    p_issue_limit: CLOUD_ISSUE_LIMIT,
  });
  if (error) throw error;
  return batch.events.length ? (data as string | null) : null;
}

// ---------------------------------------------------------------- os e-mails

const MAIL = {
  en: {
    welcomeSubject: (host: string) => `Your Pearcrow Cloud is ready: ${host}`,
    welcome: (host: string) => `Thank you for subscribing. One step left: paste this line as the first script inside the <head> of ${host}, and publish. If you already use the free Pearcrow script, replace it.`,
    welcomeCheck: "Then open your app once with ?pearcrow at the end of the address. Your dashboard will say it is connected.",
    open: "Open my dashboard",
    keep: "This link opens your dashboard without a password. Keep it to yourself.",
    help: "Stuck? Reply to this email and I'll help you install it. Valmir, founder of Pearcrow",
    alertSubject: (n: number, host: string) => (n === 1 ? `Something is breaking for visitors of ${host}` : `${n} things are breaking for visitors of ${host}`),
    alert: (host: string) => `Your visitors just hit this on ${host}:`,
    back: "is back",
    alertFoot: "One email an hour at most, and only for problems that are new or came back. You can turn alerts off in the dashboard.",
    trialSubject: (host: string) => `Your free days of Pearcrow Cloud end soon: ${host}`,
    trial: (host: string, date: string) => `Your free days for ${host} end on ${date}. After that, it's ${PRO_PRICE} a month, charged to your card.`,
    trialCancel: "Want to stop? Open your dashboard and choose Manage subscription before that date, and you pay nothing. To keep it, you don't need to do anything.",
    linkSubject: "Your Pearcrow Cloud dashboard",
    link: "Here is the link to each dashboard for this email:",
  },
  pt: {
    welcomeSubject: (host: string) => `Seu Pearcrow Cloud está pronto: ${host}`,
    welcome: (host: string) => `Obrigado por assinar. Falta um passo: cole esta linha como o primeiro script dentro do <head> de ${host} e publique. Se você já usa o script grátis da Pearcrow, troque por este.`,
    welcomeCheck: "Depois, abra seu app uma vez com ?pearcrow no fim do endereço. O painel vai mostrar que está conectado.",
    open: "Abrir meu painel",
    keep: "Este link abre seu painel sem senha. Guarde só para você.",
    help: "Travou? Responda este e-mail que eu ajudo a instalar. Valmir, fundador da Pearcrow",
    alertSubject: (n: number, host: string) => (n === 1 ? `Algo está quebrando para os visitantes de ${host}` : `${n} coisas estão quebrando para os visitantes de ${host}`),
    alert: (host: string) => `Seus visitantes acabaram de encontrar isto em ${host}:`,
    back: "voltou",
    alertFoot: "No máximo um e-mail por hora, e só para problemas novos ou que voltaram. Você pode desligar os alertas no painel.",
    trialSubject: (host: string) => `Seus dias grátis do Pearcrow Cloud estão acabando: ${host}`,
    trial: (host: string, date: string) => `Seus dias grátis para ${host} acabam em ${date}. Depois, são ${PRO_PRICE} por mês, cobrados no seu cartão.`,
    trialCancel: "Quer parar? Abra seu painel e escolha Gerenciar assinatura antes dessa data, e você não paga nada. Para continuar, não precisa fazer nada.",
    linkSubject: "Seu painel do Pearcrow Cloud",
    link: "Aqui está o link de cada painel deste e-mail:",
  },
} satisfies Record<Locale, unknown>;

const wrap = (inner: string) => `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.5;color:#15171C;max-width:560px">${inner}</div>`;
const p = (text: string, style = "") => `<p${style ? ` style="${style}"` : ""}>${escapeHtml(text)}</p>`;
const cta = (label: string, href: string) => `<p><a href="${escapeHtml(href)}" style="display:inline-block;background:#15171C;color:#FFFFFF;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">${escapeHtml(label)}</a></p>`;
const small = "font-size:13px;color:#555B57";

async function sendWelcome(app: AppRow): Promise<boolean> {
  const T = MAIL[app.locale];
  const url = cloudDashboardUrl(app.id);
  const snippet = cloudSnippet(app.key);
  return sendEmail({
    from: FROM(),
    to: app.email,
    replyTo: ownerEmail(),
    idempotencyKey: `cloud-welcome-${app.id}`,
    subject: T.welcomeSubject(app.app_host),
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

const DAY_MS = 86_400_000;

/** O aviso antes da primeira cobrança. Roda uma vez por dia, então a janela de 24 a 48 horas pega cada app uma vez só. */
export async function sendTrialReminder(appId: string, sub: Pick<Stripe.Subscription, "status" | "trial_end" | "cancel_at" | "cancel_at_period_end">, now = Date.now()): Promise<boolean> {
  const left = (sub.trial_end ?? 0) * 1000 - now;
  if (sub.status !== "trialing" || sub.cancel_at || sub.cancel_at_period_end || left < DAY_MS || left >= 2 * DAY_MS) return false;
  const app = await appRow(appId);
  if (!app) return false;
  const T = MAIL[app.locale];
  const url = cloudDashboardUrl(app.id);
  const date = new Intl.DateTimeFormat(app.locale === "pt" ? "pt-BR" : "en-US", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(sub.trial_end! * 1000));
  return sendEmail({
    from: FROM(),
    to: app.email,
    replyTo: ownerEmail(),
    idempotencyKey: `cloud-trial-${app.id}`,
    subject: T.trialSubject(app.app_host),
    text: `${T.trial(app.app_host, date)}\n\n${T.trialCancel}\n\n${T.open}: ${url}`,
    html: wrap(p(T.trial(app.app_host, date)) + p(T.trialCancel) + cta(T.open, url)),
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

/** Manda o alerta dos problemas novos, se houver. O banco garante um e-mail por hora e nunca o mesmo problema duas vezes. */
export async function sendCloudAlerts(appId: string): Promise<number> {
  const { data, error } = await db().rpc("cloud_claim_alerts", { p_app: appId, p_soft: SOFT_CAUSES });
  if (error) throw error;
  const issues = (data ?? []) as AlertRow[];
  if (!issues.length) return 0;
  const app = await appRow(appId);
  if (!app) return 0;
  const T = MAIL[app.locale];
  const causes = app.locale === "pt" ? PROBE_CAUSES_PT : PROBE_CAUSES;
  const areas = app.locale === "pt" ? PROBE_AREAS_PT : PROBE_AREAS;
  const url = cloudDashboardUrl(app.id);
  const lines = issues.slice(0, 10).map((i) => ({ title: `${areas[i.area]}: ${causes[i.cause].title}${i.reopened_at ? ` (${T.back})` : ""}`, where: i.route ? issueWhere(i) : "", why: causes[i.cause].why }));
  const sent = await sendEmail({
    from: FROM(),
    to: app.email,
    replyTo: ownerEmail(),
    subject: T.alertSubject(issues.length, app.app_host),
    text: `${T.alert(app.app_host)}\n\n${lines.map((l) => `- ${l.title}${l.where ? `\n  ${l.where}` : ""}\n  ${l.why}`).join("\n")}\n\n${T.open}: ${url}\n\n${T.alertFoot}`,
    html: wrap(
      p(T.alert(app.app_host)) +
        lines.map((l) => `<p><strong style="color:#B8200F">${escapeHtml(l.title)}</strong>${l.where ? `<br><span style="font-family:Menlo,Consolas,monospace;font-size:13px;word-break:break-all">${escapeHtml(l.where)}</span>` : ""}<br>${escapeHtml(l.why)}</p>`).join("") +
        cta(T.open, url) +
        p(T.alertFoot, small),
    ),
  });
  if (!sent) {
    const { error: release } = await db().rpc("cloud_release_alerts", { p_app: appId, p_issues: issues.map((i) => i.id) });
    if (release) throw release;
    return 0;
  }
  return issues.length;
}

/** "Perdi meu link": manda os painéis deste e-mail para ele mesmo. Não diz a quem pediu se o e-mail é cliente. */
export async function emailCloudLinks(email: string, locale: Locale): Promise<void> {
  const { data, error } = await db().from("cloud_apps").select("id,app_host").ilike("email", emailPattern(email)).neq("status", "pending").limit(20);
  if (error) throw error;
  if (!data?.length) return;
  const T = MAIL[locale];
  const links = data.map((app) => ({ host: app.app_host as string, url: cloudDashboardUrl(app.id as string) }));
  await sendEmail({
    from: FROM(),
    to: email,
    replyTo: ownerEmail(),
    subject: T.linkSubject,
    text: `${T.link}\n\n${links.map((l) => `${l.host}: ${l.url}`).join("\n")}\n\n${T.keep}`,
    html: wrap(p(T.link) + links.map((l) => cta(l.host, l.url)).join("") + p(T.keep, small)),
  });
}

// ---------------------------------------------------------------- o painel

export async function cloudDashboard(appId: string): Promise<{ app: CloudApp; issues: CloudIssue[] } | null> {
  const [row, issues] = await Promise.all([appRow(appId), db().rpc("cloud_dashboard", { p_app: appId })]);
  if (issues.error) throw issues.error;
  if (!row || row.status === "pending") return null;
  const thisMonth = row.month.slice(0, 7) === new Date().toISOString().slice(0, 7);
  return {
    app: { id: row.id, key: row.key, host: row.app_host, email: row.email, locale: row.locale, status: row.status, connectedAt: row.connected_at, cancelAt: row.cancel_at, alertsOn: row.alerts_on, monthEvents: thisMonth ? row.month_events : 0 },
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
  const { data, error } = await db().from("cloud_apps").select("id,status,stripe_session_id,stripe_subscription_id").neq("status", "ended").order("created_at", { ascending: false }).limit(200);
  if (error) throw error;
  for (const app of data ?? []) {
    try {
      if (app.status === "pending" && app.stripe_session_id) {
        const session = await stripe().checkout.sessions.retrieve(app.stripe_session_id as string);
        if (paid(session)) await activate(session);
      } else if (app.status === "active" && app.stripe_subscription_id) {
        const sub = await stripe().subscriptions.retrieve(app.stripe_subscription_id as string);
        await applySubscription(app.id as string, sub, new Date().toISOString());
        await sendTrialReminder(app.id as string, sub);
      }
    } catch (err) {
      console.error("cloud reconcile failed", app.id, err);
    }
  }
}

/** Uma vez por dia: confere as assinaturas, apaga o que venceu e manda os alertas que ficaram esperando a hora fechar. */
export async function cloudDaily(): Promise<{ alerted: number }> {
  await reconcile();
  const { error } = await db().rpc("cloud_cleanup");
  if (error) throw error;
  const { data, error: pending } = await db().from("cloud_issues").select("app_id").is("alerted_at", null).is("resolved_at", null).order("last_seen", { ascending: false }).limit(500);
  if (pending) throw pending;
  let alerted = 0;
  for (const id of new Set((data ?? []).map((r) => r.app_id as string))) alerted += await sendCloudAlerts(id);
  return { alerted };
}
