import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { CHECK_TEXT } from "@/lib/check/text";
import type { Locale } from "@/lib/i18n";
import { unstable_cache } from "next/cache";
import { redact } from "@/lib/check/redact";
import { runCheck } from "@/lib/check/run";
import { CHECK_LABELS, type ActionStep, type CheckId, type CheckReport, type CheckResult, type CheckScreenshots, type CheckStats, type CheckStatus } from "@/lib/check/types";
import type { Utm } from "@/lib/waitlist";
import { db } from "./db";
import type { Credentials } from "@/lib/check/login";
import { exploreDecider } from "./explore-agent";
import { captureServer } from "./posthog";

/**
 * O teste grátis no banco (public.app_checks): cria, roda e lê. O teste roda depois da resposta
 * da rota (after), dentro do limite de 60 s da função; o relatório consulta até terminar.
 */

/** Prazo do teste: cabe nos 60 s da função na Vercel, com folga para gravar o resultado. */
export const CHECK_DEADLINE_MS = Number(process.env.CHECK_DEADLINE_MS) || 45000;
/** Um teste "running" há mais que isso morreu no meio (a função foi encerrada). */
const STALE_MS = 6 * 60 * 1000;
/** Quanto tempo o agente usa o app, além do prazo acima (a função tem 300 s). Com login há mais telas. */
export const EXPLORE_DEADLINE_MS = Number(process.env.EXPLORE_DEADLINE_MS) || 90000;
const LOGIN_EXPLORE_MS = 150000;
/** Teto de testes por hora no site inteiro: o custo de navegador não dispara com um robô. */
const GLOBAL_PER_HOUR = Number(process.env.CHECK_GLOBAL_PER_HOUR) || 300;

export async function countRecentChecks(ipHash: string | null): Promise<number> {
  const since = new Date(Date.now() - 3600_000).toISOString();
  let query = db().from("app_checks").select("id", { count: "exact", head: true }).gte("created_at", since);
  if (ipHash) query = query.eq("ip_hash", ipHash);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

export async function overGlobalLimit(): Promise<boolean> {
  return (await countRecentChecks(null)) >= GLOBAL_PER_HOUR;
}

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

/**
 * Cria o teste e devolve o token que permite apagar o relatório. Só o hash fica no banco; o token vai
 * para o navegador de quem criou o teste (e só ele vê o botão "Delete this report").
 */
export async function createCheck(url: string, ipHash: string, unlockSource?: string, origin?: CheckOrigin): Promise<{ id: string; deleteToken: string }> {
  const deleteToken = randomBytes(24).toString("base64url");
  // já nasce completo: o reteste de um relatório pago ("recheck:<id>") e o teste diário do Monitor ("monitor:<id>")
  const unlock: Record<string, string> = unlockSource ? { unlocked_at: new Date().toISOString(), unlock_session_id: unlockSource } : {};
  const row: Record<string, string | null> = { url, ip_hash: ipHash, status: "queued", delete_token_hash: sha256(deleteToken), ...unlock };
  const source = origin ? { utm_source: origin.utm.utm_source ?? null, utm_medium: origin.utm.utm_medium ?? null, utm_campaign: origin.utm.utm_campaign ?? null, referrer: origin.referrer } : {};
  let { data, error } = await db().from("app_checks").insert({ ...row, ...source }).select("id").single();
  // a origem é um extra: se as colunas ainda não existem no banco (migração pendente), o teste começa sem ela
  if (error && origin && /utm_|referrer|schema cache/i.test(error.message)) ({ data, error } = await db().from("app_checks").insert(row).select("id").single());
  if (error || !data) throw error ?? new Error("insert failed");
  return { id: data.id as string, deleteToken };
}

/** De onde veio o teste: a campanha (utm) e o domínio de origem. */
export interface CheckOrigin {
  utm: Utm;
  referrer: string | null;
}

function tokenMatches(stored: string | null | undefined, token: string): boolean {
  if (!stored || !token) return false;
  const given = Buffer.from(sha256(token));
  const expected = Buffer.from(stored);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * A URL de um teste, só para quem o criou (o token de apagar está no navegador dessa pessoa).
 * É o que permite "testar de novo depois de corrigir" sem pedir o e-mail outra vez.
 */
export async function checkUrlForOwner(id: string, token: string): Promise<string | null> {
  return (await checkForOwner(id, token))?.url ?? null;
}

/** A URL e se o relatório já foi pago, só para quem criou o teste (o reteste herda o relatório completo). */
export async function checkForOwner(id: string, token: string): Promise<{ url: string; unlocked: boolean } | null> {
  const { data, error } = await db().from("app_checks").select("url,delete_token_hash,unlocked_at").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data || !tokenMatches(data.delete_token_hash as string | null, token)) return null;
  return { url: data.url as string, unlocked: Boolean(data.unlocked_at) };
}

/**
 * Libera o relatório completo. source: a sessão do Stripe Checkout que pagou, ou "monitor:<id>" quando veio da
 * assinatura do Monitor. Idempotente: o primeiro registro fica (o webhook e a volta do Checkout podem chegar juntos).
 */
export async function unlockCheck(id: string, source: string): Promise<void> {
  const { error } = await db().from("app_checks").update({ unlocked_at: new Date().toISOString(), unlock_session_id: source.slice(0, 200) }).eq("id", id).is("unlocked_at", null);
  if (error) throw error;
}

/** Apaga o relatório se o token confere. Devolve false quando o teste não existe ou o token é outro. */
export async function deleteCheck(id: string, token: string): Promise<boolean> {
  const { data, error } = await db().from("app_checks").select("delete_token_hash").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!tokenMatches(data?.delete_token_hash as string | null | undefined, token)) return false;
  const { error: deleteError } = await db().from("app_checks").delete().eq("id", id);
  if (deleteError) throw deleteError;
  return true;
}

/**
 * Os números agregados dos testes que as pessoas fizeram nos próprios apps (só contagens).
 * Em cache por 10 minutos: a home e o /check pedem isso a cada visita.
 */
export const checkStats = unstable_cache(
  async (): Promise<CheckStats | null> => {
    try {
      const { data, error } = await db().rpc("app_check_stats");
      if (error) throw error;
      const raw = (data ?? {}) as { checked?: number; with_failure?: number; top_failure?: { id?: string; count?: number } | null };
      const topId = raw.top_failure?.id;
      return {
        checked: raw.checked ?? 0,
        withFailure: raw.with_failure ?? 0,
        topFailure: topId && topId in CHECK_LABELS ? { id: topId as CheckId, count: raw.top_failure?.count ?? 0 } : null,
      };
    } catch (error) {
      console.error("check stats unavailable", error instanceof Error ? error.message : error);
      return null;
    }
  },
  ["app-check-stats"],
  { revalidate: 600, tags: ["app-check-stats"] },
);

/**
 * ai: false = a ordem padrão, igual todo dia (o Monitor, para comparar um dia com o outro).
 * account: a conta de teste do app, só na memória desta execução: nunca gravar nem registrar em log.
 * probeFiles: quem pediu declarou que pode testar o app (lib/check/run.ts). Roda um teste da fila. Só um processo pega cada teste (o update só vale se ainda estiver "queued"). */
export async function runQueuedCheck(id: string, locale: Locale = "en", { probeFiles = false, explore = false, ai = true, account }: { probeFiles?: boolean; explore?: boolean; ai?: boolean; account?: Credentials } = {}): Promise<void> {
  const { data, error } = await db()
    .from("app_checks")
    .update({ status: "running", started_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "queued")
    .select("url")
    .maybeSingle();
  if (error) throw error;
  if (!data) return;

  // os passos do agente vão para o banco enquanto ele anda (result.progress), para o relatório mostrar ao vivo
  let saving: Promise<unknown> = Promise.resolve();
  let lastSave = 0;
  const onStep = (steps: ActionStep[]) => {
    if (Date.now() - lastSave < 1500) return;
    lastSave = Date.now();
    const progress = steps.slice(-40);
    saving = saving.then(() => db().from("app_checks").update({ result: { progress } }).eq("id", id).eq("status", "running")).catch(() => undefined);
  };

  try {
    const { result, screenshots } = await runCheck(new URL(data.url as string), {
      deadlineMs: CHECK_DEADLINE_MS,
      locale,
      probeFiles,
      ...(explore && { explore: { deadlineMs: account ? LOGIN_EXPLORE_MS : EXPLORE_DEADLINE_MS, decide: ai ? exploreDecider() : undefined, account, onStep } }),
    });
    await saving;
    const { error: saveError } = await db()
      .from("app_checks")
      .update({ status: "done", result, screenshots, finished_at: new Date().toISOString() })
      .eq("id", id);
    if (saveError) throw saveError;
    await captureServer("app_check_completed", id, { fail: result.summary.fail, warn: result.summary.warn, pass: result.summary.pass, duration_ms: result.meta.durationMs });
  } catch (error) {
    console.error("app check failed", id, error);
    await db()
      .from("app_checks")
      .update({ status: "failed", result: null, error: CHECK_TEXT[locale].failed, finished_at: new Date().toISOString() })
      .eq("id", id);
  }
}

/** O relatório público de um teste (o id é um uuid aleatório: quem tem o link vê). */
export async function getCheck(id: string): Promise<CheckReport | null> {
  const { data, error } = await db().from("app_checks").select("id,url,status,created_at,started_at,error,result,screenshots,unlocked_at").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;

  let status = data.status as CheckStatus;
  let message = (data.error as string | null) ?? null;
  const since = Date.parse((data.started_at as string | null) ?? (data.created_at as string));
  if ((status === "running" || status === "queued") && Date.now() - since > STALE_MS) {
    status = "failed";
    message = "The check took too long and stopped. Please try again.";
    await db().from("app_checks").update({ status, error: message, finished_at: new Date().toISOString() }).eq("id", id).in("status", ["queued", "running"]);
  }
  return {
    id: data.id as string,
    url: data.url as string,
    status,
    createdAt: data.created_at as string,
    error: message,
    result: status === "done" ? ((data.result as CheckResult | null) ?? null) : null,
    ...(status === "running" && { progress: ((data.result as { progress?: ActionStep[] } | null)?.progress ?? []).map((step) => ({ ...step, label: redact(step.label), problem: step.problem && { kind: step.problem.kind, text: "" } })) }),
    screenshots: (data.screenshots as CheckScreenshots | null) ?? null,
    unlocked: Boolean(data.unlocked_at),
  };
}
