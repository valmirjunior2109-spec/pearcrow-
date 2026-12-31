import { buildAlerts, lifetimeStart, type Alert } from "@/lib/agency/calc";
import { fetchAll, fetchFinancials } from "@/lib/agency/data";
import { addDays, monthStart } from "@/lib/agency/dates";
import { SAMPLE_SUFFIX } from "@/lib/agency/sample";
import type { Agency, Client, Project, RetainerTerms } from "@/lib/agency/types";
import { hasAccess, type Subscription } from "@/lib/billing";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { db } from "./db";
import { escapeHtml, sendEmail } from "./notify";
import { sign } from "./request";

/** The Monday email: the same alerts the app shows, only for agencies that asked for it and only when something needs attention. */

/** The label of the HMAC in the unsubscribe links. */
export const UNSUBSCRIBE = "digest-unsubscribe";
const FROM = () => process.env.DIGEST_FROM_EMAIL?.trim() || "Pearcrow <alerts@pearcrow.com>";

/** The service_role ignores RLS, so every read here filters by agency. */
export async function agencyAlerts(agency: Agency, today: string): Promise<Alert[]> {
  const list = <T>(table: string) => fetchAll<T>((a, b) => db().from(table).select("*").eq("agency_id", agency.id).order("id").range(a, b));
  const [clients, projects, terms] = await Promise.all([list<Client>("clients"), list<Project>("projects"), list<RetainerTerms>("retainer_terms")]);
  const range = (from: string) => fetchFinancials(db(), agency.id, { from, to: today });
  const [recent, month, lifetime] = await Promise.all([range(addDays(today, -29)), range(monthStart(today)), range(lifetimeStart(projects, today))]);
  // made-up clients raise alerts in the app, never by email: archived clients stay quiet
  const real = clients.map((c) => (c.name.endsWith(SAMPLE_SUFFIX) ? { ...c, archived: true } : c));
  return buildAlerts({ agency, clients: real, projects, terms, today, recent, month, lifetime });
}

export function digestEmail(agency: Pick<Agency, "id" | "name">, alerts: Alert[]) {
  const urgent = alerts.filter((a) => a.severity !== "info");
  const unsubscribe = `a=${agency.id}&s=${sign(UNSUBSCRIBE, agency.id)}`;
  const page = `${SITE_URL}/unsubscribe?${unsubscribe}`;
  const subject = urgent.length === 1 ? urgent[0].title : `${urgent.length} things are eating into your margins`;
  const text = [`${agency.name}: what needs attention this week`, "", ...urgent.flatMap((a) => [a.title, a.detail, `${SITE_URL}${a.href}`, ""]), `Open Pearcrow: ${SITE_URL}/app`, "", `Stop this weekly email: ${page}`].join("\n");
  const html =
    `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#0e2a18;max-width:560px">` +
    `<p>${escapeHtml(agency.name)}: what needs attention this week</p>` +
    urgent.map((a) => `<p style="margin:20px 0"><a href="${SITE_URL}${a.href}" style="color:#017a36;font-weight:600">${escapeHtml(a.title)}</a><br>${escapeHtml(a.detail)}</p>`).join("") +
    `<p><a href="${SITE_URL}/app" style="color:#017a36">Open ${SITE_NAME}</a></p>` +
    `<p style="font-size:13px;color:#4d5e52">You get this on Mondays when a margin needs attention. <a href="${page}" style="color:#4d5e52">Stop this email</a>.</p></div>`;
  return { subject, text, html, headers: { "List-Unsubscribe": `<${SITE_URL}/api/digest/unsubscribe?${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
}

export async function sendDigests(today: string): Promise<{ agencies: number; sent: number; failed: number }> {
  const agencies = await fetchAll<Agency>((a, b) => db().from("agencies").select("*").eq("weekly_email", true).order("id").range(a, b));
  let sent = 0;
  let failed = 0;
  for (const agency of agencies) {
    try {
      const { data: plan, error: planError } = await db().from("agency_subscriptions").select("*").eq("user_id", agency.owner_id).maybeSingle();
      if (planError) throw new Error(planError.message);
      if (!hasAccess(plan as Subscription | null)) continue;
      const alerts = await agencyAlerts(agency, today);
      if (!alerts.some((a) => a.severity !== "info")) continue;
      const { data } = await db().auth.admin.getUserById(agency.owner_id);
      if (!data.user?.email || !data.user.email_confirmed_at) continue;
      // the key makes a repeated run on the same day send nothing twice
      const ok = await sendEmail({ from: FROM(), to: data.user.email, ...digestEmail(agency, alerts), idempotencyKey: `digest-${agency.id}-${today}` });
      if (ok) sent++;
      else failed++;
    } catch (error) {
      // one agency's problem never stops the others
      failed++;
      console.error("digest failed", agency.id, error instanceof Error ? error.message : error);
    }
  }
  return { agencies: agencies.length, sent, failed };
}
