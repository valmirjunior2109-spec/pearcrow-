import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type Stripe from "stripe";
import { buildIssues, isFixable, issueText } from "@/lib/check/issues";
import { displayUrl } from "@/lib/check/redact";
import type { Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { getCheck } from "./checks";
import { db } from "./db";
import { fixSessionState, fixTaskPrompt, readFixResult, rotateFixToken, startFixSession } from "./fix-agent";
import { branchExists, checksVerdict, getPull, installationToken, listRepos, mergePull, openPullRequest } from "./github";
import { escapeHtml, ownerEmail, sendEmail } from "./notify";
import { stripe } from "./stripe";
import { fixAccess, hasActiveSubscription } from "./subscription";

/**
 * Pearcrow Fix: o pedido de correção de um relatório, do pagamento ao merge. Uma máquina de estados em fix_jobs:
 *   awaiting_payment → awaiting_github (pago) → choose_repo (GitHub App instalado) → running (agente trabalhando)
 *   → pr_open (branch com a correção, PR aberto) → merged (checks passaram e a Pearcrow fez o merge; sem nenhum check, não há merge)
 * Saídas: no_changes (nada no código precisava mudar), checks_failed (o PR fica aberto para a pessoa ver), failed.
 * advanceFix() anda um passo; quem chama é a página /fix/<id> (enquanto aberta) e o agendamento diário.
 */

export type FixStatus = "awaiting_payment" | "awaiting_github" | "choose_repo" | "running" | "pr_open" | "merged" | "checks_failed" | "no_changes" | "failed";

export interface FixJob {
  id: string;
  check_id: string;
  email: string | null;
  locale: Locale;
  access_hash: string;
  status: FixStatus;
  paid_at: string | null;
  installation_ids: number[];
  github_login: string | null;
  installation_id: number | null;
  repo: string | null;
  base_branch: string | null;
  branch: string | null;
  agent_session_id: string | null;
  token_refreshed_at: string | null;
  pr_number: number | null;
  pr_url: string | null;
  summary: string | null;
  error: string | null;
  started_at: string | null;
  updated_at: string;
}

export const FIX_PRODUCT_FLAG = "fix_job_id";
/** O cookie que guarda a chave do pedido durante a ida e volta ao GitHub. */
export const FIX_KEY_COOKIE = (id: string) => `pc_fix_${id.slice(0, 8)}`;
const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
const fixPath = (id: string, key: string, locale: Locale) => `${locale === "pt" ? "/pt" : ""}/fix/${id}?k=${encodeURIComponent(key)}`;
export const fixUrl = (id: string, key: string, locale: Locale) => `${SITE_URL}${fixPath(id, key, locale)}`;

/** Um pedido novo para o relatório. Devolve o id e a chave do link (a chave só existe aqui e no link). */
export async function createFixJob(input: { checkId: string; locale: Locale; email?: string | null }): Promise<{ id: string; key: string }> {
  const key = randomBytes(24).toString("base64url");
  const { data, error } = await db()
    .from("fix_jobs")
    .insert({ check_id: input.checkId, locale: input.locale, email: input.email ?? null, access_hash: hashKey(key) })
    .select("id")
    .single();
  if (error) throw error;
  return { id: data.id as string, key };
}

export async function getFixJob(id: string): Promise<FixJob | null> {
  const { data, error } = await db().from("fix_jobs").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as FixJob | null) ?? null;
}

/** O pedido, se a chave do link confere. */
export async function fixJobForKey(id: string, key: string | null | undefined): Promise<FixJob | null> {
  if (!key || key.length > 100) return null;
  const job = await getFixJob(id);
  if (!job) return null;
  const a = Buffer.from(job.access_hash);
  const b = Buffer.from(hashKey(key));
  return a.length === b.length && timingSafeEqual(a, b) ? job : null;
}

async function update(id: string, patch: Partial<Omit<FixJob, "id">> & Record<string, unknown>): Promise<void> {
  const { error } = await db().from("fix_jobs").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------- pagamento

/** O pagamento da assinatura liberou este pedido (webhook ou volta do Checkout). Idempotente. */
export async function markFixPaid(jobId: string, email: string | null, source: string): Promise<void> {
  const { error } = await db()
    .from("fix_jobs")
    .update({ paid_at: new Date().toISOString(), email, stripe_session_id: source, status: "awaiting_github", updated_at: new Date().toISOString() })
    .eq("id", jobId)
    .is("paid_at", null);
  if (error) throw error;
}

/** A volta do Checkout (?session_id=): confere no Stripe e libera, sem esperar o webhook. */
export async function confirmFixCheckout(job: FixJob, sessionId: string): Promise<boolean> {
  if (job.paid_at) return true;
  if (!/^cs_[A-Za-z0-9_]{10,250}$/.test(sessionId)) return false;
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe().checkout.sessions.retrieve(sessionId);
  } catch {
    return false;
  }
  if (session.mode !== "subscription" || session.status !== "complete" || session.metadata?.[FIX_PRODUCT_FLAG] !== job.id) return false;
  await markFixPaid(job.id, session.customer_details?.email ?? session.customer_email ?? null, session.id);
  return true;
}

/**
 * Quem já assina: o pedido nasce com o e-mail e a chave só vai por e-mail (abrir o link prova que a pessoa é dona
 * do e-mail). Ao abrir, se a assinatura desse e-mail está valendo, o pedido fica pago.
 */
export async function claimWithSubscription(job: FixJob): Promise<boolean> {
  if (job.paid_at) return true;
  if (!job.email || !(await hasActiveSubscription(job.email))) return false;
  await markFixPaid(job.id, job.email, "subscription");
  return true;
}

export async function emailFixLink(job: { id: string; email: string; locale: Locale }, key: string, appHost: string): Promise<boolean> {
  const pt = job.locale === "pt";
  const link = fixUrl(job.id, key, job.locale);
  const subject = pt ? `Corrigir ${appHost} no GitHub` : `Fix ${appHost} on GitHub`;
  const text = pt
    ? `Abra este link para conectar o GitHub e a Pearcrow corrigir os problemas de ${appHost}:\n\n${link}\n\nSe não foi você, ignore este e-mail.`
    : `Open this link to connect GitHub and let Pearcrow fix the problems on ${appHost}:\n\n${link}\n\nIf this wasn't you, ignore this email.`;
  return sendEmail({ from: FROM(), to: job.email, replyTo: ownerEmail(), subject, text, html: `<p>${escapeHtml(text.split("\n\n")[0])}</p><p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p><p>${escapeHtml(text.split("\n\n")[2])}</p>` });
}

const FROM = () => process.env.MONITOR_FROM_EMAIL?.trim() || "Pearcrow <alerts@pearcrow.com>";

// ---------------------------------------------------------------- GitHub

export async function setInstallations(job: FixJob, login: string, installationIds: number[]): Promise<void> {
  await update(job.id, { github_login: login, installation_ids: installationIds, status: installationIds.length ? "choose_repo" : "awaiting_github" });
}

/** Começa a correção no repositório escolhido (só um dos repositórios que as instalações da pessoa liberaram). */
export async function startFix(job: FixJob, repoName: string): Promise<FixJob> {
  if (job.status !== "choose_repo") throw new FixError("This fix already started or isn't ready yet.", "BAD_STATE");
  if (!job.paid_at || !job.email || !(await hasActiveSubscription(job.email))) throw new FixError("An active Pearcrow subscription is required.", "PAYMENT_REQUIRED");
  // correções liberam depois dos primeiros 30 dias pagos (e sem cancelamento agendado)
  const access = await fixAccess(job.email);
  if (!access.ok) {
    const when = access.availableAt ? ` on ${access.availableAt.toISOString().slice(0, 10)}` : "";
    throw new FixError(`AI fixes unlock after your first 30 days on the plan${when}. Your report and daily monitor already work.`, "FIX_NOT_YET");
  }
  const repos = await listRepos(job.installation_ids);
  const repo = repos.find((r) => r.full_name.toLowerCase() === repoName.toLowerCase());
  if (!repo) throw new FixError("Pearcrow can't access that repository. Add it to the GitHub App installation first.", "REPO_NOT_ALLOWED");

  const check = await getCheck(job.check_id);
  if (!check?.result) throw new FixError("The report for this fix is gone.", "NO_REPORT");
  const issues = buildIssues(check.result, "en").filter(isFixable);
  if (!issues.length) throw new FixError("This report has no problems to fix.", "NOTHING_TO_FIX");

  // trava o pedido antes de criar a sessão: duas abas não começam duas correções
  const { data: locked, error } = await db().from("fix_jobs").update({ status: "running", repo: repo.full_name, installation_id: repo.installation_id, base_branch: repo.default_branch, started_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", job.id).eq("status", "choose_repo").select("id");
  if (error) throw error;
  if (!locked?.length) throw new FixError("This fix already started.", "BAD_STATE");

  const branch = `pearcrow/fix-${job.id.slice(0, 8)}`;
  try {
    const token = await installationToken(repo.installation_id, repo.full_name);
    const problems = issues.map((issue, i) => `### ${i + 1}. ${issueText(issue, "en")}`).join("\n\n");
    const prompt = fixTaskPrompt({ repo: repo.full_name, baseBranch: repo.default_branch, branch, appUrl: displayUrl(check.result.finalUrl || check.url), problems, security: issues.some((i) => i.kind === "security") });
    const sessionId = await startFixSession({ jobId: job.id, repo: repo.full_name, baseBranch: repo.default_branch, branch, token, prompt });
    await update(job.id, { branch, agent_session_id: sessionId, token_refreshed_at: new Date().toISOString() });
  } catch (err) {
    console.error("fix start failed", job.id, err);
    await update(job.id, { status: "failed", error: "Couldn't start the fixer. Nothing was changed in your repository.", finished_at: new Date().toISOString() });
    throw new FixError("Couldn't start the fix. Nothing was changed in your repository.", "START_FAILED");
  }
  return (await getFixJob(job.id))!;
}

export class FixError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}

const RUN_TIMEOUT_MS = 3 * 60 * 60 * 1000;
const TOKEN_REFRESH_MS = 40 * 60 * 1000;
const CHECKS_TIMEOUT_MS = 6 * 60 * 60 * 1000;
/** Sem nenhum check depois deste tempo, o repositório não tem CI: o PR fica aberto para a pessoa revisar, sem merge. */
const NO_CHECKS_GRACE_MS = 10 * 60 * 1000;

/** Anda um passo do pedido (agente → PR → checks → merge). Seguro para chamar várias vezes ao mesmo tempo. */
export async function advanceFix(job: FixJob): Promise<FixJob> {
  if (job.status === "running" && job.agent_session_id && job.repo && job.installation_id && job.branch) {
    const state = await fixSessionState(job.agent_session_id);
    if (state === "working") {
      if (job.started_at && Date.now() - Date.parse(job.started_at) > RUN_TIMEOUT_MS) {
        await finish(job, "failed", { error: "The fixer took too long and stopped. Nothing was merged." });
      } else if (!job.token_refreshed_at || Date.now() - Date.parse(job.token_refreshed_at) > TOKEN_REFRESH_MS) {
        await rotateFixToken(job.agent_session_id, await installationToken(job.installation_id, job.repo));
        await update(job.id, { token_refreshed_at: new Date().toISOString() });
      }
      return (await getFixJob(job.id))!;
    }
    const result = await readFixResult(job.agent_session_id);
    const token = await installationToken(job.installation_id, job.repo);
    const pushed = await branchExists(token, job.repo, job.branch);
    if (!pushed) {
      if (result?.status === "no_changes") await finish(job, "no_changes", { summary: result.summary ?? null });
      else await finish(job, "failed", { summary: result?.summary ?? null, error: "The fixer couldn't push a fix. Nothing was changed in your repository." });
      return (await getFixJob(job.id))!;
    }
    const title = result?.title?.trim() || "Fix production problems found by Pearcrow";
    const body = prBody(job, result?.summary, await touchesSecurity(job));
    const pr = await openPullRequest(token, job.repo, { head: job.branch, base: job.base_branch ?? "main", title, body });
    await update(job.id, { status: "pr_open", pr_number: pr.number, pr_url: pr.html_url, summary: result?.summary ?? null });
    return advanceFix((await getFixJob(job.id))!);
  }

  if (job.status === "pr_open" && job.repo && job.installation_id && job.pr_number) {
    const token = await installationToken(job.installation_id, job.repo);
    const pr = await getPull(token, job.repo, job.pr_number);
    if (pr.merged) return finish(job, "merged", {}, true);
    if (pr.state === "closed") return finish(job, "failed", { error: "The pull request was closed without merging." });
    const verdict = await checksVerdict(token, job.repo, pr.head.sha);
    if (verdict === "failed") return finish(job, "checks_failed", { error: "Your repository's checks failed on the fix, so Pearcrow didn't merge it. The pull request stays open for you to look at." });
    if (verdict === "none") {
      if (Date.now() - Date.parse(job.updated_at) < NO_CHECKS_GRACE_MS) return job;
      return finish(job, "checks_failed", { error: "Your repository has no automated checks, so Pearcrow didn't merge the fix. The pull request is open for you to review and merge." });
    }
    if (verdict === "pending" || pr.mergeable === null) {
      if (Date.now() - Date.parse(job.updated_at) > CHECKS_TIMEOUT_MS) return finish(job, "checks_failed", { error: "Your repository's checks didn't finish in time, so Pearcrow didn't merge. The pull request stays open." });
      return job;
    }
    if (pr.mergeable === false) return finish(job, "checks_failed", { error: "The pull request has a merge conflict, so Pearcrow didn't merge it. It stays open for you." });
    // segurança: quem decide é a pessoa (uma chave ainda precisa ser trocada, um header pode bloquear algo no app)
    if (await touchesSecurity(job)) return finish(job, "checks_failed", { error: "Your checks passed. This fix touches security, so Pearcrow leaves the merge to you: review the pull request, replace any exposed key first, then merge." });
    try {
      await mergePull(token, job.repo, job.pr_number, pr.head.sha, `Pearcrow fix (#${job.pr_number})`);
    } catch (err) {
      const again = await getPull(token, job.repo, job.pr_number).catch(() => null);
      if (!again?.merged) {
        console.error("fix merge failed", job.id, err);
        return finish(job, "checks_failed", { error: "GitHub refused the merge (branch protection or required reviews). The pull request stays open for you." });
      }
    }
    return finish(job, "merged", {}, true);
  }
  return job;
}

/** A correção mexe em segurança? Sem o relatório para conferir, assume que sim e deixa o merge para a pessoa. */
async function touchesSecurity(job: FixJob): Promise<boolean> {
  const check = await getCheck(job.check_id);
  return !check?.result || buildIssues(check.result, "en").some((issue) => issue.kind === "security");
}

async function finish(job: FixJob, status: FixStatus, patch: Partial<FixJob>, merged = false): Promise<FixJob> {
  const { data, error } = await db()
    .from("fix_jobs")
    .update({ ...patch, status, finished_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...(merged ? { merged_at: new Date().toISOString() } : {}) })
    .eq("id", job.id)
    .eq("status", job.status)
    .select("*");
  if (error) throw error;
  const next = (data?.[0] as FixJob | undefined) ?? (await getFixJob(job.id))!;
  // só quem mudou o status manda o e-mail (duas chamadas ao mesmo tempo não mandam dois)
  if (data?.length && next.email) await emailOutcome(next).catch(() => false);
  return next;
}

/** Com segurança no meio, o PR não leva o link do relatório: num repositório público, ele mostraria a falha antes da correção. */
function prBody(job: FixJob, summary: string | undefined, security: boolean): string {
  return [
    "Pearcrow ran your live app in a real browser, found these problems, and fixed them in the code.",
    "",
    summary?.trim() || "_The fixer didn't leave a summary._",
    "",
    "---",
    ...(security ? [] : [`Report: ${SITE_URL}/check/${job.check_id}`]),
    security
      ? "Pearcrow doesn't merge this one: review it and merge it yourself. If a key was exposed, replace it at its provider first."
      : "Pearcrow merges this automatically when your repository's checks pass. If your repository has no automated checks, it stays open for you to review and merge. To stop it, close the pull request.",
  ].join("\n");
}

async function emailOutcome(job: FixJob): Promise<boolean> {
  if (!job.email) return false;
  const pt = job.locale === "pt";
  const lines: Record<string, [string, string]> = {
    merged: pt ? ["A correção entrou no seu código", `A Pearcrow fez o merge do PR em ${job.repo}: ${job.pr_url}`] : ["The fix is merged", `Pearcrow merged the pull request in ${job.repo}: ${job.pr_url}`],
    checks_failed: pt ? ["O PR da correção ficou aberto", `${job.error ?? ""} ${job.pr_url ?? ""}`] : ["The fix pull request is open", `${job.error ?? ""} ${job.pr_url ?? ""}`],
    no_changes: pt ? ["Nada para mudar no código", `O agente não achou nada no código de ${job.repo} para corrigir. Detalhes: ${SITE_URL}/check/${job.check_id}`] : ["Nothing to change in the code", `The fixer found nothing in ${job.repo}'s code to change. Details: ${SITE_URL}/check/${job.check_id}`],
    failed: pt ? ["A correção não terminou", `${job.error ?? ""} Nada foi alterado no branch principal.`] : ["The fix didn't finish", `${job.error ?? ""} Nothing was changed on your main branch.`],
  };
  const entry = lines[job.status];
  if (!entry) return false;
  const [subject, text] = entry;
  return sendEmail({ from: FROM(), to: job.email, replyTo: ownerEmail(), subject: `Pearcrow Fix: ${subject}`, text, html: `<p>${escapeHtml(text)}</p>` });
}

/** Os pedidos ainda em andamento (o agendamento anda todos). */
export async function activeFixJobs(): Promise<FixJob[]> {
  const { data, error } = await db().from("fix_jobs").select("*").in("status", ["running", "pr_open"]).order("updated_at").limit(50);
  if (error) throw error;
  return (data as FixJob[]) ?? [];
}

/** O que a página /fix/<id> recebe (sem hashes, tokens nem ids de sessão). */
export interface FixView {
  id: string;
  status: FixStatus;
  appUrl: string | null;
  problems: number;
  githubLogin: string | null;
  repo: string | null;
  prUrl: string | null;
  summary: string | null;
  error: string | null;
}

export async function fixView(job: FixJob): Promise<FixView> {
  const check = await getCheck(job.check_id);
  const problems = check?.result ? buildIssues(check.result, "en").filter(isFixable).length : 0;
  return {
    id: job.id,
    status: job.status,
    appUrl: check ? displayUrl(check.result?.finalUrl || check.url) : null,
    problems,
    githubLogin: job.github_login,
    repo: job.repo,
    prUrl: job.pr_url,
    summary: job.summary,
    error: job.error,
  };
}
