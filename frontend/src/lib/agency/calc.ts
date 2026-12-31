import type { Agency, Client, Financials, Project, RetainerTerms } from "./types";
import { addDays, daysBetween, formatDay } from "./dates";

/**
 * The margin math on top of the totals the database returns. Pure functions: the app, the weekly email and the tests
 * all use these, so a client can never be "healthy" on one screen and "low" on another.
 */

export interface Totals {
  revenue: number;
  labor: number;
  direct: number;
  /** labor + direct */
  cost: number;
  profit: number;
  /** percent of revenue; null when there is no revenue to divide by */
  margin: number | null;
  hours: number;
}

export function totals(revenue: number, labor: number, direct: number, hours: number): Totals {
  const cost = labor + direct;
  const profit = round2(revenue - cost);
  return { revenue: round2(revenue), labor: round2(labor), direct: round2(direct), cost: round2(cost), profit, margin: revenue > 0 ? (profit / revenue) * 100 : null, hours: round2(hours) };
}
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export type Health = "loss" | "low" | "watch" | "healthy" | "nocost" | "idle";
export const HEALTH_LABELS: Record<Health, string> = {
  loss: "Losing money",
  low: "Low margin",
  watch: "Below target",
  healthy: "Healthy",
  nocost: "No costs logged",
  idle: "No activity",
};
type Thresholds = Pick<Agency, "target_margin" | "alert_margin">;

export function health(t: Totals, agency: Thresholds): Health {
  if (t.revenue === 0 && t.cost === 0) return "idle";
  if (t.profit < 0) return "loss";
  // a 100% margin usually means nobody logged hours yet: never call that healthy
  if (t.cost === 0) return "nocost";
  if (t.margin === null || t.margin < agency.alert_margin) return "low";
  return t.margin < agency.target_margin ? "watch" : "healthy";
}

/** The profit missing to reach the target margin at the same revenue, i.e. the costs to cut (0 when it is already there). */
export function gapToTarget(t: Totals, agency: Pick<Agency, "target_margin">): number {
  return Math.max(0, round2((t.revenue * agency.target_margin) / 100 - t.profit));
}

/** The extra revenue that reaches the target margin with the same costs. More than the gap: the target applies to it too. */
export function feesToTarget(t: Totals, agency: Pick<Agency, "target_margin">): number {
  return Math.max(0, round2(t.cost / (1 - agency.target_margin / 100) - t.revenue));
}

export interface ProjectRow extends Totals {
  project: Project;
  health: Health;
}
export interface ClientRow extends Totals {
  client: Client;
  projects: ProjectRow[];
  /** costs of the client that belong to no single project (already inside `direct`) */
  shared: number;
  health: Health;
  gap: number;
}
export interface Report {
  clients: ClientRow[];
  byProject: Map<string, ProjectRow>;
  /** all clients together, before overhead */
  gross: Totals;
  overhead: number;
  net: number;
  netMargin: number | null;
  gap: number;
}

const sum = <T>(items: T[], pick: (item: T) => number) => items.reduce((acc, item) => acc + pick(item), 0);

export function buildReport(input: { agency: Thresholds; clients: Client[]; projects: Project[]; financials: Financials }): Report {
  const { agency, financials } = input;
  const byProject = new Map<string, ProjectRow>();
  const lines = new Map(financials.projects.map((line) => [line.project_id, line]));
  for (const project of input.projects) {
    const line = lines.get(project.id);
    const t = totals(line?.revenue ?? 0, line?.labor_cost ?? 0, line?.direct_cost ?? 0, line?.hours ?? 0);
    byProject.set(project.id, { ...t, project, health: health(t, agency) });
  }
  const sharedCosts = new Map(financials.client_costs.map((c) => [c.client_id, c.amount]));
  const clients = input.clients.map((client): ClientRow => {
    const projects = [...byProject.values()].filter((row) => row.project.client_id === client.id);
    const shared = sharedCosts.get(client.id) ?? 0;
    const t = totals(sum(projects, (p) => p.revenue), sum(projects, (p) => p.labor), sum(projects, (p) => p.direct) + shared, sum(projects, (p) => p.hours));
    return { ...t, client, projects, shared, health: health(t, agency), gap: gapToTarget(t, agency) };
  });
  clients.sort((a, b) => b.profit - a.profit || a.client.name.localeCompare(b.client.name));
  const gross = totals(sum(clients, (c) => c.revenue), sum(clients, (c) => c.labor), sum(clients, (c) => c.direct), sum(clients, (c) => c.hours));
  const net = round2(gross.profit - financials.overhead);
  return { clients, byProject, gross, overhead: financials.overhead, net, netMargin: gross.revenue > 0 ? (net / gross.revenue) * 100 : null, gap: round2(sum(clients, (c) => c.gap)) };
}

/* ---------------------------------------------------------------- retainers */

/** The terms in force on a day (the first ones, if the day comes before them). Same rule as the database. */
export function termsOn(terms: RetainerTerms[], projectId: string, day: string): RetainerTerms | null {
  const own = terms.filter((t) => t.project_id === projectId).sort((a, b) => a.effective_from.localeCompare(b.effective_from));
  return own.filter((t) => t.effective_from <= day).at(-1) ?? own[0] ?? null;
}

/** Is the project running on this day? A retainer or hourly project with no end date runs until it is ended. */
export function runningOn(project: Project, day: string): boolean {
  return project.status === "active" && project.start_date <= day && (!project.end_date || project.end_date >= day);
}

/* ---------------------------------------------------------------- fixed fee */

/**
 * Where a fixed-fee project stands: everything it will bring in against everything spent so far. Costs only go up, so
 * this is the best margin the project can still reach.
 */
export function bestCase(project: Project, lifetime: Totals, today: string): Totals {
  const total = daysBetween(project.start_date, project.end_date!) + 1;
  const done = Math.min(total, Math.max(0, daysBetween(project.start_date, today) + 1));
  const toCome = ((project.fixed_fee ?? 0) * (total - done)) / total;
  return totals(lifetime.revenue + toCome, lifetime.labor, lifetime.direct, lifetime.hours);
}

/* ---------------------------------------------------------------- alerts */

export type Severity = "critical" | "warning" | "info";
export interface Alert {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
  href: string;
}

const pct = (n: number) => `${n.toFixed(1)}%`;
const hrs = (n: number) => `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })} h`;

export function buildAlerts(input: {
  agency: Agency;
  clients: Client[];
  projects: Project[];
  terms: RetainerTerms[];
  today: string;
  /** the last 30 days */
  recent: Financials;
  /** the current calendar month so far */
  month: Financials;
  /** from the start of the oldest open fixed-fee project until today */
  lifetime: Financials;
}): Alert[] {
  const { agency, today, terms } = input;
  const money = moneyFormatter(agency.currency);
  const clients = input.clients.filter((c) => !c.archived);
  const clientName = new Map(clients.map((c) => [c.id, c.name]));
  const projects = input.projects.filter((p) => clientName.has(p.client_id));
  const recent = buildReport({ ...input, clients, projects, financials: input.recent });
  const month = buildReport({ ...input, clients, projects, financials: input.month }).byProject;
  const lifetime = buildReport({ ...input, clients, projects, financials: input.lifetime }).byProject;
  const alerts: Alert[] = [];
  const flaggedClients = new Set<string>();
  const label = (p: Project) => `${clientName.get(p.client_id)} · ${p.name}`;

  for (const project of projects) {
    const href = `/app/projects/${project.id}`;
    const row = recent.byProject.get(project.id)!;

    if (project.billing_type === "fixed") {
      if (project.status !== "active" || project.start_date > today) continue;
      const life = lifetime.get(project.id)!;
      const best = bestCase(project, life, today);
      if (life.cost > 0 && (best.profit < 0 || (best.margin ?? 0) < agency.alert_margin)) {
        flaggedClients.add(project.client_id);
        alerts.push({
          id: `fixed-margin:${project.id}`,
          severity: "critical",
          title: best.profit < 0 ? `${label(project)} is losing money` : `${label(project)} can't reach your minimum margin`,
          detail: `${money(life.cost)} spent against ${money(best.revenue)} of total revenue. Even with no more work, it ends at ${best.margin === null ? money(best.profit) : `a ${pct(best.margin)} margin`}.`,
          href,
        });
      }
      if (project.budget_hours && life.hours >= project.budget_hours * 0.8) {
        const over = life.hours > project.budget_hours;
        alerts.push({
          id: `budget:${project.id}`,
          severity: over ? "critical" : "warning",
          title: `${label(project)} ${over ? "is over its hour budget" : "is close to its hour budget"}`,
          detail: `${hrs(life.hours)} logged of ${hrs(project.budget_hours)} budgeted (${Math.round((life.hours / project.budget_hours) * 100)}%).`,
          href,
        });
      }
      continue;
    }

    if (row.health === "loss" || row.health === "low") {
      flaggedClients.add(project.client_id);
      alerts.push(marginAlert(`margin:${project.id}`, label(project), row, agency, money, href));
    }

    if (project.billing_type === "retainer" && runningOn(project, today)) {
      const now = termsOn(terms, project.id, today);
      const used = month.get(project.id)!.hours;
      if (now?.included_hours && used >= now.included_hours * 0.8) {
        const over = used > now.included_hours;
        alerts.push({
          id: `retainer-hours:${project.id}`,
          severity: over ? "critical" : "warning",
          title: `${label(project)} ${over ? "is over-serviced this month" : "has used most of this month's hours"}`,
          detail: `${hrs(used)} worked of ${hrs(now.included_hours)} included${over ? `: ${hrs(used - now.included_hours)} not covered by the fee` : ""}.`,
          href,
        });
      }
      if (project.renewal_date && project.renewal_date >= today && project.renewal_date <= addDays(today, 30)) {
        alerts.push({
          id: `renewal:${project.id}`,
          severity: row.health === "watch" || row.health === "low" || row.health === "loss" ? "warning" : "info",
          title: `${label(project)} renews on ${formatDay(project.renewal_date)}`,
          detail:
            row.health !== "nocost" && row.margin !== null && row.margin < agency.target_margin
              ? `It ran at a ${pct(row.margin)} margin in the last 30 days, below your ${agency.target_margin}% target. Review the fee before renewing.`
              : "Check the fee and the included hours before it renews.",
          href,
        });
      }
    }
  }

  for (const row of recent.clients) {
    const href = `/app/clients/${row.client.id}`;
    if ((row.health === "loss" || row.health === "low") && !flaggedClients.has(row.client.id)) {
      alerts.push(marginAlert(`client-margin:${row.client.id}`, row.client.name, row, agency, money, href));
    }
    if (row.health === "nocost") {
      alerts.push({
        id: `no-costs:${row.client.id}`,
        severity: "info",
        title: `No hours or costs logged for ${row.client.name}`,
        detail: `${money(row.revenue)} of revenue in the last 30 days and nothing on the cost side, so its margin isn't real yet.`,
        href,
      });
    }
  }

  const order: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

function marginAlert(id: string, name: string, t: Totals, agency: Agency, money: (n: number) => string, href: string): Alert {
  const figures = `${money(t.revenue)} of revenue, ${money(t.cost)} of costs`;
  if (t.profit < 0) return { id, severity: "critical", title: `${name} is losing money`, detail: `${figures} in the last 30 days: ${money(t.profit)}.`, href };
  return { id, severity: "warning", title: `${name} is below your minimum margin`, detail: `${pct(t.margin ?? 0)} margin in the last 30 days (${figures}). Your minimum is ${agency.alert_margin}%.`, href };
}

/** The start of the `lifetime` period that buildAlerts needs. */
export function lifetimeStart(projects: Project[], today: string): string {
  return projects.filter((p) => p.billing_type === "fixed" && p.status === "active").reduce((min, p) => (p.start_date < min ? p.start_date : min), today);
}

/* ---------------------------------------------------------------- formatting */

export function moneyFormatter(currency: string, digits: 0 | 2 = 0): (n: number) => string {
  const format = new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits });
  // no "-$0"
  return (n) => format.format(Math.abs(n) < (digits ? 0.005 : 0.5) ? 0 : n);
}
export function formatPercent(n: number | null): string {
  return n === null ? "–" : `${n.toFixed(1)}%`;
}
export function formatHours(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
