import { buildIssues } from "@/lib/check/issues";
import type { CheckResult } from "@/lib/check/types";
import { adminFromRequest } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";

/**
 * GET ?days=30 → o funil da validação por canal: visitantes → testes → relatórios com problema → viram a oferta
 * de US$ 29 → pagaram. O canal é "utm_source / utm_campaign" (ou o domínio de origem, ou "direct").
 * Os testes do Monitor e os retestes de relatório pago ficam de fora: não são aquisição.
 * Visitantes: IPs (em hash) distintos com page_view; o canal de um evento é o da visita em que ele aconteceu.
 * Também: quem abriu o checkout do relatório (cta_click "check_unlock_checkout") e não pagou, os motivos de um teste
 * não começar (cta_click "check_fail_<código>", do formulário) e quem voltou (page_view em dois dias ou mais).
 */

export interface FunnelRow {
  channel: string;
  visitors: number;
  checks: number;
  withProblems: number;
  offerViews: number;
  checkoutStarts: number;
  paid: number;
}

export interface FunnelExtras {
  /** Por que o teste não começou, do formulário: código → vezes. */
  failures: Record<string, number>;
  /** Visitantes com page_view em dois dias diferentes ou mais. */
  returning: number;
}

const channelOf = (source?: string | null, campaign?: string | null, referrer?: string | null) =>
  source ? `${source}${campaign ? ` / ${campaign}` : ""}` : referrer ? `ref: ${referrer}` : "direct";

export async function GET(request: Request) {
  const admin = await adminFromRequest(request);
  if (!admin) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const days = Math.min(365, Math.max(1, Number(new URL(request.url).searchParams.get("days")) || 30));
  const since = new Date(Date.now() - days * 86_400_000).toISOString();

  const base = "status,result,unlocked_at,unlock_session_id";
  const loadChecks = (columns: string) => db().from("app_checks").select(columns).gte("created_at", since).is("monitor_id", null).order("created_at", { ascending: false }).limit(5_000);
  const [events, first] = await Promise.all([
    db().from("waitlist_events").select("event,detail,utm_source,utm_campaign,referrer,ip_hash,created_at").in("event", ["page_view", "offer_view", "cta_click"]).gte("created_at", since).limit(50_000),
    loadChecks(`${base},utm_source,utm_campaign,referrer`),
  ]);
  // sem a migração da origem (20261218100000_check_origin.sql), os testes entram como "direct"
  const checks = first.error && /utm_|referrer/i.test(first.error.message) ? await loadChecks(base) : first;
  if (events.error) return errorJson(events.error.message, 500, "DB_ERROR");
  if (checks.error) return errorJson(checks.error.message, 500, "DB_ERROR");

  const rows = new Map<string, FunnelRow & { ips: Set<string> }>();
  const row = (channel: string) => {
    let found = rows.get(channel);
    if (!found) rows.set(channel, (found = { channel, visitors: 0, checks: 0, withProblems: 0, offerViews: 0, checkoutStarts: 0, paid: 0, ips: new Set() }));
    return found;
  };

  const everyone = new Set<string>();
  const daysSeen = new Map<string, Set<string>>();
  const failures: Record<string, number> = {};
  for (const e of events.data ?? []) {
    const detail = e.detail ?? "";
    if (e.event === "cta_click" && detail.startsWith("check_fail_")) {
      const code = detail.slice("check_fail_".length);
      failures[code] = (failures[code] ?? 0) + 1;
      continue;
    }
    if (e.event === "cta_click" && detail !== "check_unlock_checkout") continue;
    const r = row(channelOf(e.utm_source, e.utm_campaign, e.referrer));
    if (e.event === "page_view" && e.ip_hash) {
      r.ips.add(e.ip_hash);
      everyone.add(e.ip_hash);
      const seen = daysSeen.get(e.ip_hash) ?? new Set<string>();
      seen.add(String(e.created_at).slice(0, 10));
      daysSeen.set(e.ip_hash, seen);
    }
    if (e.event === "offer_view" && detail === "unlock") r.offerViews += 1;
    if (e.event === "cta_click") r.checkoutStarts += 1;
  }
  const returning = [...daysSeen.values()].filter((seen) => seen.size > 1).length;

  for (const c of (checks.data ?? []) as unknown as Record<string, unknown>[]) {
    const session = typeof c.unlock_session_id === "string" ? c.unlock_session_id : "";
    if (session.includes(":")) continue; // reteste ou Monitor
    const r = row(channelOf(c.utm_source as string | null, c.utm_campaign as string | null, c.referrer as string | null));
    r.checks += 1;
    if (c.status === "done" && c.result && buildIssues(c.result as CheckResult, "en").length > 0) r.withProblems += 1;
    if (c.unlocked_at && session) r.paid += 1;
  }

  const list: FunnelRow[] = [...rows.values()]
    .map(({ ips, ...r }) => ({ ...r, visitors: ips.size }))
    .sort((a, b) => b.paid - a.paid || b.checks - a.checks || b.visitors - a.visitors);
  const total = list.reduce<FunnelRow>(
    (sum, r) => ({ channel: "total", visitors: sum.visitors + r.visitors, checks: sum.checks + r.checks, withProblems: sum.withProblems + r.withProblems, offerViews: sum.offerViews + r.offerViews, checkoutStarts: sum.checkoutStarts + r.checkoutStarts, paid: sum.paid + r.paid }),
    { channel: "total", visitors: 0, checks: 0, withProblems: 0, offerViews: 0, checkoutStarts: 0, paid: 0 },
  );
  // a mesma pessoa pode ter vindo por mais de um canal: o total conta cada uma uma vez
  const extras: FunnelExtras = { failures, returning };
  return json({ days, rows: list, total: { ...total, visitors: everyone.size }, ...extras });
}
