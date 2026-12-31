/**
 * Prospecção: lê uma lista de apps e escreve, para cada um, a mensagem pronta para mandar ao dono.
 *
 * Os termos do site pedem que só se teste um app com permissão do dono. Por isso há dois modos, por linha:
 *
 *  - Com a coluna `asked` (o link do post em que o dono pediu feedback ou teste do app: Show HN, r/SideProject,
 *    "roast my app", um tweet pedindo testers): o script roda o teste grátis de verdade pela API de produção,
 *    espera o relatório e escreve a mensagem com o link dele e o problema mais grave.
 *  - Sem `asked`: o script não testa nada. Escreve um convite com o link do /check já preenchido com a URL do
 *    app, para o próprio dono rodar o teste com um clique.
 *
 * Entrada: CSV com cabeçalho. Só `url` é obrigatória.
 *
 *   url,name,asked,locale,channel
 *   acme-notes.lovable.app,Ana,https://news.ycombinator.com/item?id=123,en,hn
 *   meuapp.vercel.app,João,,pt,x
 *
 * Também aceita um .txt com uma URL por linha (todas viram convite).
 *
 *   npm run outreach -- leads.csv
 *   npm run outreach -- leads.csv --out outreach-out
 *
 * Saída na pasta --out (padrão: outreach-out): messages.md (para copiar e colar) e results.csv.
 * O estado fica em state.json na mesma pasta: rodar de novo continua de onde parou, sem testar de novo.
 * A API aceita 5 testes por hora por IP; quando o limite chega, o script para e diz quando rodar de novo.
 * Os testes saem marcados com utm_source=outreach, para o painel do funil separar a prospecção do resto.
 * PEARCROW_URL troca o site (padrão: https://pearcrow.com).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildIssues, countIssues, isProblem, problemCount, type CheckIssue, type IssueCounts } from "../src/lib/check/issues";
import type { CheckReport } from "../src/lib/check/types";
import type { LockedPreview } from "../src/lib/check/unlock";

type Locale = "en" | "pt";
type Mode = "report" | "invite";
type Status = "done" | "clean" | "error" | "pending";

interface Lead {
  url: string;
  name: string;
  asked: string;
  locale: Locale;
  channel: string;
}

interface Outcome {
  url: string;
  mode: Mode;
  status: Status;
  link: string;
  problems: number;
  worst: string;
  message: string;
  error: string;
}

const BASE = (process.env.PEARCROW_URL || "https://pearcrow.com").replace(/\/+$/, "");
const POLL_MS = 4000;
const REPORT_TIMEOUT_MS = 150_000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** CSV simples: vírgula, aspas duplas com "" dentro. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean) && !r[0].startsWith("#"));
}

function readLeads(file: string): Lead[] {
  const text = readFileSync(file, "utf8");
  const rows = parseCsv(text);
  if (!rows.length) return [];
  const header = rows[0].map((h) => h.toLowerCase());
  const hasHeader = header.includes("url");
  const col = (name: string) => (hasHeader ? header.indexOf(name) : name === "url" ? 0 : -1);
  const get = (row: string[], name: string) => (col(name) >= 0 ? (row[col(name)] ?? "") : "");
  const seen = new Set<string>();
  const leads: Lead[] = [];
  for (const row of hasHeader ? rows.slice(1) : rows) {
    const url = get(row, "url");
    if (!url || seen.has(url)) continue;
    seen.add(url);
    leads.push({ url, name: get(row, "name"), asked: get(row, "asked"), locale: get(row, "locale").toLowerCase() === "pt" ? "pt" : "en", channel: get(row, "channel").toLowerCase() || "direct" });
  }
  return leads;
}

const hostOf = (url: string) => {
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).host;
  } catch {
    return url;
  }
};

const localePrefix = (locale: Locale) => (locale === "pt" ? "/pt" : "");

function utm(lead: Lead, mode: Mode) {
  return { utm_source: "outreach", utm_medium: lead.channel, utm_campaign: `outreach_${mode}` };
}

function inviteLink(lead: Lead): string {
  const params = new URLSearchParams({ url: lead.url, ...utm(lead, "invite") });
  return `${BASE}${localePrefix(lead.locale)}/check?${params}`;
}

class RateLimited extends Error {}

async function startCheck(lead: Lead): Promise<string> {
  const response = await fetch(`${BASE}/api/check`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: lead.url, locale: lead.locale, utm: utm(lead, "report") }),
  });
  const data = (await response.json().catch(() => ({}))) as { id?: string; error?: { message?: string; code?: string } };
  if (response.status === 429) throw new RateLimited(data.error?.message ?? "Rate limited.");
  if (!response.ok || !data.id) throw new Error(data.error?.message ?? `HTTP ${response.status}`);
  return data.id;
}

async function waitReport(id: string, locale: Locale): Promise<CheckReport> {
  const deadline = Date.now() + REPORT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await sleep(POLL_MS);
    const response = await fetch(`${BASE}/api/check/${id}?l=${locale}`);
    if (!response.ok) continue;
    const report = (await response.json()) as CheckReport;
    if (report.status === "done" || report.status === "failed") return report;
  }
  throw new Error("The report took too long. Open the link to see it.");
}

/** Quantos problemas e o mais grave, do relatório trancado (preview) ou do completo. */
function summarize(report: CheckReport, locale: Locale): { problems: number; worst: CheckIssue | null } {
  if (report.locked && report.preview) {
    const preview: LockedPreview = report.preview;
    return publicOnly(preview.counts, preview.example ? [preview.example] : []);
  }
  if (!report.result) return { problems: 0, worst: null };
  const issues = buildIssues(report.result, locale);
  return publicOnly(countIssues(issues), issues);
}

/** Uma falha de segurança nunca vai na mensagem (que pode ser uma resposta pública): avise o dono em particular. */
function publicOnly(counts: IssueCounts, issues: CheckIssue[]): { problems: number; worst: CheckIssue | null } {
  if (counts.security) console.warn(`  ! ${counts.security} security problem(s): not in the message. Tell the owner in private.`);
  return { problems: problemCount(counts) - (counts.security ?? 0), worst: issues.find((issue) => isProblem(issue) && issue.kind !== "security") ?? null };
}

const hi = (lead: Lead) => (lead.name ? (lead.locale === "pt" ? `Oi, ${lead.name}!` : `Hi ${lead.name},`) : lead.locale === "pt" ? "Oi!" : "Hi,");

function reportMessage(lead: Lead, link: string, problems: number, worst: CheckIssue | null): string {
  const host = hostOf(lead.url);
  const where = worst?.route ? ` (${worst.route})` : "";
  if (lead.locale === "pt") {
    return [
      `${hi(lead)} Vi seu post pedindo feedback do ${host}.`,
      `Rodei ele na Pearcrow, um teste que eu fiz para apps feitos com IA: abre o app num navegador limpo e procura crashes, chamadas de API que falham e páginas quebradas.`,
      `Achou ${problems} possíve${problems === 1 ? "l problema" : "is problemas"}. O mais grave: "${worst?.title ?? "veja no relatório"}"${where}.`,
      `Relatório (o primeiro problema aparece inteiro, de graça): ${link}`,
      `Espero que ajude!`,
    ].join("\n");
  }
  return [
    `${hi(lead)} saw your post asking for feedback on ${host}.`,
    `I ran it through Pearcrow, a check I built for AI-made apps: it opens the app in a clean browser and looks for crashes, failing API calls and broken pages.`,
    `It found ${problems} possible problem${problems === 1 ? "" : "s"}. The worst one: "${worst?.title ?? "see the report"}"${where}.`,
    `Report (the first problem is shown in full, free): ${link}`,
    `Hope it helps!`,
  ].join("\n");
}

function inviteMessage(lead: Lead, link: string): string {
  const host = hostOf(lead.url);
  if (lead.locale === "pt") {
    return [
      `${hi(lead)} Eu faço a Pearcrow, um teste grátis para apps feitos com IA: crashes, chamadas de API que falham, páginas quebradas e layout no celular.`,
      `Quer ver o que ele acha no ${host}? É um clique, leva cerca de um minuto e não precisa de cadastro: ${link}`,
    ].join("\n");
  }
  return [
    `${hi(lead)} I build Pearcrow, a free check for AI-made apps: crashes, failing API calls, broken pages and layout on phones.`,
    `Want to see what it finds on ${host}? One click, about a minute, no sign-up: ${link}`,
  ].join("\n");
}

async function handle(lead: Lead): Promise<Outcome> {
  const base = { url: lead.url, problems: 0, worst: "", error: "" };
  if (!lead.asked) {
    const link = inviteLink(lead);
    return { ...base, mode: "invite", status: "done", link, message: inviteMessage(lead, link) };
  }
  const id = await startCheck(lead);
  const link = `${BASE}${localePrefix(lead.locale)}/check/${id}`;
  try {
    const report = await waitReport(id, lead.locale);
    if (report.status === "failed") return { ...base, mode: "report", status: "error", link, message: "", error: report.error ?? "The check failed." };
    const { problems, worst } = summarize(report, lead.locale);
    if (!problems) return { ...base, mode: "report", status: "clean", link, message: "" };
    return { ...base, mode: "report", status: "done", link, problems, worst: worst?.title ?? "", message: reportMessage(lead, link, problems, worst) };
  } catch (error) {
    return { ...base, mode: "report", status: "error", link, message: "", error: error instanceof Error ? error.message : String(error) };
  }
}

function writeOutputs(dir: string, leads: Lead[], state: Record<string, Outcome>) {
  const csv = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const lines = [["url", "name", "channel", "mode", "status", "problems", "worst", "link", "error"].map(csv).join(",")];
  const md = ["# Outreach messages", "", `Generated ${new Date().toISOString()} from ${BASE}.`, ""];
  for (const lead of leads) {
    const out = state[lead.url];
    if (!out) continue;
    lines.push([lead.url, lead.name, lead.channel, out.mode, out.status, out.problems, out.worst, out.link, out.error].map(csv).join(","));
    if (out.status !== "done") continue;
    md.push(`## ${hostOf(lead.url)}${lead.name ? ` (${lead.name})` : ""}`, "");
    md.push(`- channel: ${lead.channel}${lead.asked ? `\n- reply to: ${lead.asked}` : ""}\n- mode: ${out.mode}${out.mode === "report" ? `, ${out.problems} problem(s)` : ""}`, "");
    md.push("```", out.message, "```", "");
  }
  writeFileSync(join(dir, "results.csv"), `${lines.join("\n")}\n`);
  writeFileSync(join(dir, "messages.md"), md.join("\n"));
}

async function main() {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out");
  const dir = outIndex >= 0 ? args[outIndex + 1] : "outreach-out";
  const file = args.find((arg, i) => !arg.startsWith("--") && i !== outIndex + 1);
  if (!file || !existsSync(file)) {
    console.error("Usage: npm run outreach -- <leads.csv> [--out outreach-out]");
    process.exit(1);
  }
  mkdirSync(dir, { recursive: true });
  const statePath = join(dir, "state.json");
  const state: Record<string, Outcome> = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf8")) : {};
  const leads = readLeads(file);
  const save = () => {
    writeFileSync(statePath, JSON.stringify(state, null, 2));
    writeOutputs(dir, leads, state);
  };

  let limited = "";
  for (const [index, lead] of leads.entries()) {
    const previous = state[lead.url];
    if (previous && previous.status !== "pending" && previous.status !== "error") continue;
    if (limited && lead.asked) {
      state[lead.url] = { url: lead.url, mode: "report", status: "pending", link: "", problems: 0, worst: "", message: "", error: limited };
      continue;
    }
    console.error(`[${index + 1}/${leads.length}] ${lead.url} (${lead.asked ? "report" : "invite"})`);
    try {
      state[lead.url] = await handle(lead);
    } catch (error) {
      if (error instanceof RateLimited) {
        limited = error.message;
        state[lead.url] = { url: lead.url, mode: "report", status: "pending", link: "", problems: 0, worst: "", message: "", error: limited };
      } else {
        state[lead.url] = { url: lead.url, mode: "report", status: "error", link: "", problems: 0, worst: "", message: "", error: error instanceof Error ? error.message : String(error) };
      }
    }
    const out = state[lead.url];
    console.error(`  ${out.status}${out.problems ? `, ${out.problems} problem(s)` : ""}${out.error ? `: ${out.error}` : ""}`);
    save();
  }
  save();

  const all = leads.map((lead) => state[lead.url]).filter(Boolean);
  const count = (status: Status) => all.filter((o) => o.status === status).length;
  console.error(`\nMessages ready: ${count("done")}. Nothing found: ${count("clean")}. Errors: ${count("error")}. Waiting: ${count("pending")}.`);
  console.error(`Open ${join(dir, "messages.md")}.`);
  if (limited) console.error(`The API limit was reached (${limited}). Run the same command again in an hour to continue.`);
}

void main();
