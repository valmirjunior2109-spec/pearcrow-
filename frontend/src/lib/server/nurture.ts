import { buildIssues, countIssues, isProblem, problemCount } from "@/lib/check/issues";
import { FREE_CHECK_ANCHOR } from "@/lib/founding";
import type { Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { shareUrl } from "@/lib/waitlist";
import { getCheck } from "./checks";
import { db } from "./db";
import { foundingSpots, LEGACY_FOUNDING_SPOTS } from "./founding";
import { escapeHtml, ownerEmail, sendEmail } from "./notify";
import { NURTURE_MAIL, type Block, type FollowupContext, type Mail, type MailContext } from "./nurture-copy";
import { sign, verifySignature } from "./request";

/**
 * A sequência de e-mails da lista de espera (supabase/migrations/20261206000000_email_nurture.sql).
 *
 *   passo  quando (dias desde a inscrição)  e-mail       pula quando
 *   0      0 (na hora, e o agendamento)     welcome      -
 *   1      2                                run_check    a pessoa já rodou um teste com este e-mail
 *   2      5                                founding     já recebeu o e-mail do teste (ele já faz a oferta) ou já é cliente
 *   3      9                                lesson       -
 *   4      14                               last_call    as vagas acabaram ou já é cliente
 *
 * À parte, o check_followup: quem rodou o /check com e-mail e o teste achou problemas recebe, a partir de 2 h
 * depois, um e-mail com os problemas e a oferta da verificação manual. Tem prioridade sobre a sequência.
 *
 * Regras: no máximo um e-mail por pessoa por execução e um a cada 2 dias (fora as boas-vindas); quem é
 * Founding Customer ou já pediu a verificação grátis não recebe ofertas; descadastro para tudo. Sem
 * NURTURE_ENABLED=1, nada é enviado: o agendamento só conta o que enviaria (para conferir antes de ligar).
 */

export const NURTURE_STEPS = [
  { kind: "welcome", day: 0 },
  { kind: "run_check", day: 2 },
  { kind: "founding", day: 5 },
  { kind: "lesson", day: 9 },
  { kind: "last_call", day: 14 },
] as const;
export const NURTURE_DONE = NURTURE_STEPS.length;

type StepKind = (typeof NURTURE_STEPS)[number]["kind"];
export type SendKind = StepKind | "check_followup";

const DAY = 86400_000;
const MIN_GAP_MS = 2 * DAY - 3600_000; // "2 dias", com folga de 1 h para o agendamento diário não pular um dia
const FOLLOWUP_DELAY_MS = 2 * 3600_000;
const UNSUB = "unsubscribe";

export const nurtureEnabled = () => process.env.NURTURE_ENABLED?.trim() === "1";
const FROM = () => process.env.NURTURE_FROM_EMAIL?.trim() || "Valmir from Pearcrow <valmir@pearcrow.com>";

export interface NurtureRow {
  id: string;
  email: string;
  name: string | null;
  ref_code: string | null;
  priority_flow: string | null;
  conversion_path: string | null;
  nurture_started_at: string;
  nurture_step: number;
  nurture_last_at: string | null;
  last_check_id: string | null;
  check_followup_at: string | null;
}

const COLUMNS = "id,email,name,ref_code,priority_flow,conversion_path,nurture_started_at,nurture_step,nurture_last_at,last_check_id,check_followup_at";

const localeOf = (row: Pick<NurtureRow, "conversion_path">): Locale => (row.conversion_path?.startsWith("/pt") ? "pt" : "en");

export const unsubscribeToken = (id: string) => sign(UNSUB, id);
export const validUnsubscribeToken = (id: string, token: unknown) => verifySignature(UNSUB, id, token);
const unsubscribeUrl = (id: string, locale: Locale) => `${SITE_URL}/api/nurture/unsubscribe?${new URLSearchParams({ id, t: unsubscribeToken(id), ...(locale === "pt" ? { l: "pt" } : {}) })}`;

/** Os links levam UTM: o relatório da lista de espera separa o que veio dos e-mails. */
function tracked(path: string, kind: SendKind): string {
  const [base, hash] = path.split("#");
  const url = new URL(base, SITE_URL);
  url.searchParams.set("utm_source", "email");
  url.searchParams.set("utm_medium", "nurture");
  url.searchParams.set("utm_campaign", kind);
  return `${url.href}${hash ? `#${hash}` : ""}`;
}

function context(row: NurtureRow, locale: Locale, kind: SendKind, spots: { left: number | null }): MailContext {
  const pt = locale === "pt";
  return {
    name: row.name,
    checkUrl: tracked(pt ? "/pt/check" : "/check", kind),
    signupUrl: tracked("/check/signup", kind),
    freeCheckUrl: tracked(`${pt ? "/pt/founding" : "/founding"}#${FREE_CHECK_ANCHOR}`, kind),
    referralUrl: row.ref_code ? shareUrl("copy", row.ref_code, pt) : null,
    flow: row.priority_flow,
    spotsLeft: spots.left,
    spotsTotal: LEGACY_FOUNDING_SPOTS,
  };
}

// ---------------------------------------------------------------- o e-mail em texto e em HTML

const linkify = (escaped: string) => escaped.replace(/https?:\/\/[^\s<]+[^\s<.,;:)]/g, (url) => `<a href="${url}" style="color:#4A50D9">${url}</a>`);

function render(mail: Mail, footer: string): { text: string; html: string } {
  const textBlock = (b: Block) => (Array.isArray(b) ? b.map((item) => `- ${item}`).join("\n") : b);
  const htmlBlock = (b: Block) =>
    Array.isArray(b) ? `<ul style="padding-left:20px">${b.map((item) => `<li style="margin:6px 0">${linkify(escapeHtml(item))}</li>`).join("")}</ul>` : `<p>${linkify(escapeHtml(b))}</p>`;
  return {
    text: `${mail.blocks.map(textBlock).join("\n\n")}\n\n--\n${footer}`,
    // um e-mail pessoal, quase só texto: é o fundador escrevendo, não uma newsletter
    html: [
      `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.55;color:#111;max-width:560px">`,
      ...mail.blocks.map(htmlBlock),
      `<p style="margin-top:28px;font-size:12px;color:#666">${linkify(escapeHtml(footer))}</p>`,
      `</div>`,
    ].join(""),
  };
}

async function deliver(row: NurtureRow, locale: Locale, kind: SendKind, mail: Mail): Promise<boolean> {
  const unsubscribe = unsubscribeUrl(row.id, locale);
  const { text, html } = render(mail, NURTURE_MAIL[locale].footer(unsubscribe));
  return sendEmail({
    from: FROM(),
    to: row.email,
    replyTo: ownerEmail(),
    subject: mail.subject,
    text,
    html,
    // descadastro em um clique no Gmail e no Yahoo (RFC 8058): o POST na mesma URL descadastra
    headers: { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    tags: [{ name: "nurture", value: kind }],
  });
}

// ---------------------------------------------------------------- quem não recebe ofertas

/** Os e-mails de quem já é Founding Customer (ou reservou) e de quem já pediu a verificação grátis. */
async function customerEmails(): Promise<Set<string>> {
  const tables = ["founding_subscriptions", "founding_commitments", "verification_requests"] as const;
  const results = await Promise.all(tables.map((t) => db().from(t).select("email").not("email", "is", null).limit(5000)));
  const emails = new Set<string>();
  for (const { data, error } of results) {
    if (error) throw error;
    for (const r of data ?? []) if (typeof r.email === "string") emails.add(r.email.trim().toLowerCase());
  }
  return emails;
}

// ---------------------------------------------------------------- reservar o passo antes de enviar

/**
 * Avança o passo só se ninguém avançou antes (a página de inscrição e o agendamento podem tentar ao mesmo tempo):
 * quem consegue o update envia; se o envio falhar, o passo volta.
 */
async function claimStep(row: NurtureRow, to: number): Promise<boolean> {
  const { data, error } = await db().from("waitlist").update({ nurture_step: to, nurture_last_at: new Date().toISOString() }).eq("id", row.id).eq("nurture_step", row.nurture_step).is("unsubscribed_at", null).select("id");
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

async function releaseStep(row: NurtureRow, to: number): Promise<void> {
  await db().from("waitlist").update({ nurture_step: row.nurture_step, nurture_last_at: row.nurture_last_at }).eq("id", row.id).eq("nurture_step", to);
}

async function logSend(row: NurtureRow, kind: SendKind, locale: Locale): Promise<void> {
  const { error } = await db().from("nurture_sends").insert({ waitlist_id: row.id, kind, locale });
  if (error) console.error("nurture log failed", error);
}

// ---------------------------------------------------------------- o e-mail do teste

/** O e-mail sobre o teste do /check: os problemas encontrados e a oferta da verificação manual. null = nada a enviar. */
async function followupMail(row: NurtureRow, locale: Locale, spots: { left: number | null }): Promise<Mail | "skip" | "wait"> {
  const report = await getCheck(row.last_check_id!);
  if (!report || report.status === "failed") return "skip";
  if (report.status !== "done" || !report.result) return Date.now() - Date.parse(report.createdAt) > DAY ? "skip" : "wait";
  if (Date.now() - Date.parse(report.createdAt) < FOLLOWUP_DELAY_MS) return "wait";
  const issues = buildIssues(report.result, locale).filter(isProblem);
  const problems = problemCount(countIssues(issues));
  if (problems === 0) return "skip";
  let host = report.url;
  try {
    host = new URL(report.url).host;
  } catch {}
  const ctx: FollowupContext = {
    ...context(row, locale, "check_followup", spots),
    host,
    problems,
    lines: issues.slice(0, 3).map((issue) => `${issue.title}${issue.route ? ` (${issue.route})` : ""}`),
    reportUrl: tracked(`${locale === "pt" ? "/pt" : ""}/check/${report.id}`, "check_followup"),
  };
  return NURTURE_MAIL[locale].check_followup(ctx);
}

// ---------------------------------------------------------------- uma pessoa

export type Outcome = { kind: SendKind; sent: boolean } | { kind: SendKind; skipped: true } | null;

/**
 * Decide e envia (no máximo) um e-mail para esta inscrição. `customers` e `spots` vêm de fora para o agendamento
 * consultar uma vez só. Com dryRun, decide sem enviar nem gravar nada.
 */
export async function nurtureOne(row: NurtureRow, customers: Set<string>, spots: { left: number | null }, dryRun: boolean, now = Date.now()): Promise<Outcome> {
  const locale = localeOf(row);
  const isCustomer = customers.has(row.email.toLowerCase());
  const gapOk = !row.nurture_last_at || now - Date.parse(row.nurture_last_at) >= MIN_GAP_MS;

  // 1. o e-mail do teste, primeiro: é o momento de maior interesse
  if (row.last_check_id && !row.check_followup_at && !isCustomer && (gapOk || row.nurture_step <= 1)) {
    const mail = await followupMail(row, locale, spots);
    if (mail !== "wait") {
      if (dryRun) return mail === "skip" ? { kind: "check_followup", skipped: true } : { kind: "check_followup", sent: false };
      // reserva antes de enviar: só um envio por teste, mesmo com duas execuções ao mesmo tempo
      const { data, error } = await db().from("waitlist").update({ check_followup_at: new Date().toISOString(), ...(mail === "skip" ? {} : { nurture_last_at: new Date().toISOString() }) }).eq("id", row.id).is("check_followup_at", null).select("id");
      if (error) throw error;
      if (!data?.length) return null;
      if (mail === "skip") return { kind: "check_followup", skipped: true };
      const sent = await deliver(row, locale, "check_followup", mail);
      if (sent) await logSend(row, "check_followup", locale);
      else await db().from("waitlist").update({ check_followup_at: null, nurture_last_at: row.nurture_last_at }).eq("id", row.id);
      return { kind: "check_followup", sent };
    }
  }

  // 2. a sequência
  if (row.nurture_step >= NURTURE_DONE) return null;
  const step = NURTURE_STEPS[row.nurture_step];
  if (now - Date.parse(row.nurture_started_at) < step.day * DAY - 3600_000) return null;
  if (step.kind !== "welcome" && !gapOk) return null;

  const skip =
    (step.kind === "run_check" && !!row.last_check_id) ||
    (step.kind === "founding" && (isCustomer || !!row.check_followup_at)) ||
    (step.kind === "last_call" && (isCustomer || spots.left === 0));
  if (skip) {
    if (!dryRun) await db().from("waitlist").update({ nurture_step: row.nurture_step + 1 }).eq("id", row.id).eq("nurture_step", row.nurture_step);
    return { kind: step.kind, skipped: true };
  }
  if (dryRun) return { kind: step.kind, sent: false };

  const next = row.nurture_step + 1;
  if (!(await claimStep(row, next))) return null;
  const mail = NURTURE_MAIL[locale][step.kind](context(row, locale, step.kind, spots));
  const sent = await deliver(row, locale, step.kind, mail);
  if (sent) await logSend(row, step.kind, locale);
  else await releaseStep(row, next);
  return { kind: step.kind, sent };
}

// ---------------------------------------------------------------- o agendamento

export interface NurtureReport {
  enabled: boolean;
  candidates: number;
  sent: Partial<Record<SendKind, number>>;
  /** com NURTURE_ENABLED desligado: o que seria enviado */
  wouldSend: Partial<Record<SendKind, number>>;
  skipped: number;
  failed: number;
}

/** Espera entre envios: o Resend aceita poucas chamadas por segundo no plano grátis. */
const SEND_SPACING_MS = Number(process.env.NURTURE_SPACING_MS) || 600;

export async function runNurture(limit: number, deadlineMs: number): Promise<NurtureReport> {
  const enabled = nurtureEnabled();
  const started = Date.now();
  const { data, error } = await db()
    .from("waitlist")
    .select(COLUMNS)
    .is("unsubscribed_at", null)
    .or(`nurture_step.lt.${NURTURE_DONE},and(last_check_id.not.is.null,check_followup_at.is.null)`)
    .order("nurture_last_at", { ascending: true, nullsFirst: true })
    .limit(limit);
  if (error) throw error;
  const rows = (data ?? []) as unknown as NurtureRow[];

  const [customers, spotsNow] = await Promise.all([customerEmails(), foundingSpots()]);
  const spots = { left: spotsNow?.left ?? null };
  const report: NurtureReport = { enabled, candidates: rows.length, sent: {}, wouldSend: {}, skipped: 0, failed: 0 };

  for (const row of rows) {
    if (Date.now() - started > deadlineMs) break;
    try {
      const outcome = await nurtureOne(row, customers, spots, !enabled);
      if (!outcome) continue;
      if ("skipped" in outcome) report.skipped += 1;
      else if (!enabled) report.wouldSend[outcome.kind] = (report.wouldSend[outcome.kind] ?? 0) + 1;
      else if (outcome.sent) {
        report.sent[outcome.kind] = (report.sent[outcome.kind] ?? 0) + 1;
        await new Promise((r) => setTimeout(r, SEND_SPACING_MS));
      } else report.failed += 1;
    } catch (err) {
      report.failed += 1;
      console.error("nurture failed for one row", row.id, err);
    }
  }
  return report;
}

/** As boas-vindas na hora da inscrição (o agendamento cobre se falhar). Nunca lança. */
export async function sendWelcome(refCode: string | null): Promise<void> {
  if (!refCode || !nurtureEnabled()) return;
  try {
    const { data, error } = await db().from("waitlist").select(COLUMNS).eq("ref_code", refCode).is("unsubscribed_at", null).maybeSingle();
    if (error || !data) return;
    const row = data as unknown as NurtureRow;
    if (row.nurture_step !== 0) return;
    await nurtureOne(row, new Set(), { left: null }, false);
  } catch (err) {
    console.error("welcome email failed", err);
  }
}

/** Liga o teste do /check à inscrição de quem o fez (para o e-mail sobre ele). Nunca lança. */
export async function linkCheck(refCode: string | null, checkId: string): Promise<void> {
  if (!refCode) return;
  try {
    const { error } = await db().from("waitlist").update({ last_check_id: checkId, check_followup_at: null }).eq("ref_code", refCode).is("unsubscribed_at", null);
    if (error) console.error("link check to waitlist failed (has supabase/migrations/20261206000000_email_nurture.sql run?)", error.message);
  } catch (err) {
    console.error("link check to waitlist failed", err);
  }
}

/** Descadastra. Devolve false se a inscrição não existe. */
export async function unsubscribe(id: string): Promise<boolean> {
  const { data, error } = await db().from("waitlist").update({ unsubscribed_at: new Date().toISOString() }).eq("id", id).is("unsubscribed_at", null).select("id");
  if (error) throw error;
  if (data?.length) return true;
  const { data: existing } = await db().from("waitlist").select("id").eq("id", id).maybeSingle();
  return !!existing;
}
