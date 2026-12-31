import assert from "node:assert/strict";
import test from "node:test";
import { bestCase, buildAlerts, buildReport, feesToTarget, gapToTarget, health, lifetimeStart, moneyFormatter, termsOn, totals } from "../src/lib/agency/calc";
import { addDays, daysBetween, monthEnd, monthStart, periodRange } from "../src/lib/agency/dates";
import type { Agency, Client, Financials, Project, RetainerTerms } from "../src/lib/agency/types";

const agency: Agency = { id: "a", owner_id: "u", name: "Studio", currency: "USD", target_margin: 50, alert_margin: 30, weekly_email: true };
const client = (id: string, extra: Partial<Client> = {}): Client => ({ id, name: `Client ${id}`, contact_name: null, contact_email: null, notes: null, archived: false, ...extra });
const project = (id: string, client_id: string, extra: Partial<Project> = {}): Project => ({ id, client_id, name: `Project ${id}`, billing_type: "retainer", fixed_fee: null, hourly_rate: null, budget_hours: null, start_date: "2026-01-01", end_date: null, renewal_date: null, status: "active", ...extra });
const line = (project_id: string, revenue: number, labor_cost: number, direct_cost = 0, hours = 0) => ({ project_id, revenue, labor_cost, direct_cost, hours });
const fin = (projects: Financials["projects"], client_costs: Financials["client_costs"] = [], overhead = 0): Financials => ({ projects, client_costs, overhead });
const none = fin([]);
const alerts = (input: Partial<Parameters<typeof buildAlerts>[0]>) => buildAlerts({ agency, clients: [client("1")], projects: [], terms: [], today: "2026-06-15", recent: none, month: none, lifetime: none, ...input });

test("margins: profit over revenue, and no division by zero", () => {
  const t = totals(1000, 400, 100, 10);
  assert.deepEqual([t.cost, t.profit, t.margin], [500, 500, 50]);
  assert.equal(totals(0, 100, 0, 2).margin, null);
  assert.equal(totals(0.3, 0.1, 0.2, 0).profit, 0);
});

test("health: thresholds are inclusive and a missing cost is never healthy", () => {
  const at = (revenue: number, cost: number) => health(totals(revenue, cost, 0, 0), agency);
  assert.equal(at(100, 50), "healthy");
  assert.equal(at(100, 51), "watch");
  assert.equal(at(100, 70), "watch");
  assert.equal(at(100, 71), "low");
  assert.equal(at(100, 100), "low");
  assert.equal(at(100, 101), "loss");
  assert.equal(at(0, 10), "loss");
  assert.equal(at(100, 0), "nocost");
  assert.equal(at(0, 0), "idle");
});

test("gap to target: the extra profit needed at the same revenue", () => {
  assert.equal(gapToTarget(totals(1000, 700, 0, 0), agency), 200);
  assert.equal(gapToTarget(totals(1000, 400, 0, 0), agency), 0);
  assert.equal(gapToTarget(totals(0, 80, 0, 0), agency), 80);
});

test("fees to target: charging that much more really lands on the target", () => {
  const extra = feesToTarget(totals(1000, 700, 0, 0), agency);
  assert.equal(extra, 400);
  assert.equal(totals(1000 + extra, 700, 0, 0).margin, 50);
  assert.equal(feesToTarget(totals(1000, 400, 0, 0), agency), 0);
});

test("report: projects roll up to clients, clients to the agency, overhead only to net", () => {
  const report = buildReport({
    agency,
    clients: [client("1"), client("2")],
    projects: [project("a", "1"), project("b", "1"), project("c", "2")],
    financials: fin([line("a", 1000, 300, 100, 5), line("b", 500, 100, 0, 2), line("c", 800, 900, 0, 20)], [{ client_id: "1", amount: 50 }], 200),
  });
  const [first, second] = report.clients;
  assert.deepEqual([first.client.id, first.revenue, first.cost, first.profit, first.shared, first.hours], ["1", 1500, 550, 950, 50, 7]);
  assert.deepEqual([second.client.id, second.profit, second.health, second.gap], ["2", -100, "loss", 500]);
  assert.deepEqual([report.gross.revenue, report.gross.profit, report.overhead, report.net, report.gap], [2300, 850, 200, 650, 500]);
  assert.equal(report.netMargin!.toFixed(4), ((650 / 2300) * 100).toFixed(4));
});

test("retainer terms: the latest at or before the day", () => {
  const t = (effective_from: string, monthly_fee: number): RetainerTerms => ({ id: effective_from, project_id: "a", effective_from, monthly_fee, included_hours: null });
  const terms = [t("2026-03-01", 200), t("2026-01-01", 100)];
  assert.deepEqual(["2025-12-01", "2026-02-28", "2026-03-01", "2026-09-01"].map((d) => termsOn(terms, "a", d)?.monthly_fee), [100, 100, 200, 200]);
  assert.equal(termsOn(terms, "z", "2026-03-01"), null);
});

test("fixed fee: the best margin still possible", () => {
  const p = project("a", "1", { billing_type: "fixed", fixed_fee: 1000, start_date: "2026-06-01", end_date: "2026-06-20" });
  // 10 of 20 days: 500 earned, 500 to come, 800 already spent
  const best = bestCase(p, totals(500, 800, 0, 20), "2026-06-10");
  assert.deepEqual([best.revenue, best.profit, best.margin], [1000, 200, 20]);
  assert.equal(bestCase(p, totals(1000, 800, 0, 20), "2026-08-01").revenue, 1000);
});

test("alerts: loss, low margin, and one alert per problem", () => {
  const list = alerts({ projects: [project("a", "1"), project("b", "1")], recent: fin([line("a", 1000, 1200), line("b", 1000, 800)]) });
  assert.deepEqual(list.map((a) => [a.id, a.severity]), [["margin:a", "critical"], ["margin:b", "warning"]]);
  assert.match(list[0].detail, /-\$200/);
  assert.deepEqual(alerts({ projects: [project("a", "1")], recent: fin([line("a", 1000, 400)]) }), []);
});

test("alerts: a client dragged down by its shared costs", () => {
  const list = alerts({ projects: [project("a", "1")], recent: fin([line("a", 1000, 400)], [{ client_id: "1", amount: 400 }]) });
  assert.deepEqual(list.map((a) => a.id), ["client-margin:1"]);
});

test("alerts: retainer hours at 80% and over 100%, this month's terms", () => {
  const terms: RetainerTerms[] = [{ id: "t", project_id: "a", effective_from: "2026-01-01", monthly_fee: 1000, included_hours: 10 }];
  const at = (hours: number) => alerts({ projects: [project("a", "1")], terms, recent: fin([line("a", 1000, 400)]), month: fin([line("a", 500, 200, 0, hours)]) }).map((a) => a.severity);
  assert.deepEqual([at(7.9), at(8), at(10), at(10.5)], [[], ["warning"], ["warning"], ["critical"]]);
});

test("alerts: fixed-fee projects use their whole life, not the last 30 days", () => {
  const p = project("a", "1", { billing_type: "fixed", fixed_fee: 1000, budget_hours: 20, start_date: "2026-06-01", end_date: "2026-06-30" });
  const list = alerts({ projects: [p], recent: fin([line("a", 500, 900)]), lifetime: fin([line("a", 500, 900, 0, 22)]) });
  assert.deepEqual(list.map((a) => a.id), ["fixed-margin:a", "budget:a"]);
  // early spending on a project that can still make its margin is not a problem, for the project or the client
  assert.deepEqual(alerts({ projects: [p], recent: fin([line("a", 100, 150)]), lifetime: fin([line("a", 100, 150, 0, 3)]) }).filter((a) => a.id.startsWith("fixed")), []);
  assert.equal(lifetimeStart([p, project("b", "1")], "2026-06-15"), "2026-06-01");
});

test("alerts: renewals in the next 30 days, no-cost clients, archived clients stay quiet", () => {
  const renewing = project("a", "1", { renewal_date: "2026-07-01" });
  assert.deepEqual(alerts({ projects: [renewing], recent: fin([line("a", 1000, 600)]) }).map((a) => [a.id, a.severity]), [["renewal:a", "warning"]]);
  assert.deepEqual(alerts({ projects: [{ ...renewing, renewal_date: "2026-09-01" }], recent: fin([line("a", 1000, 400)]) }), []);
  assert.deepEqual(alerts({ projects: [project("a", "1")], recent: fin([line("a", 1000, 0)]) }).map((a) => a.id), ["no-costs:1"]);
  assert.deepEqual(alerts({ clients: [client("1", { archived: true })], projects: [project("a", "1")], recent: fin([line("a", 1000, 2000)]) }), []);
});

test("dates: month edges, leap years and periods that stop today", () => {
  assert.deepEqual([monthStart("2026-01-15", -1), monthEnd("2028-02-10"), addDays("2026-12-31", 1), daysBetween("2026-01-01", "2027-01-01")], ["2025-12-01", "2028-02-29", "2027-01-01", 365]);
  assert.deepEqual(periodRange("30d", "2026-06-30"), { from: "2026-06-01", to: "2026-06-30" });
  assert.deepEqual(periodRange("last_month", "2026-03-31"), { from: "2026-02-01", to: "2026-02-28" });
  assert.deepEqual(periodRange("12m", "2026-12-31"), { from: "2026-01-01", to: "2026-12-31" });
});

test("money: no negative zero", () => {
  assert.equal(moneyFormatter("USD")(-0.2), "$0");
  assert.equal(moneyFormatter("EUR", 2)(1234.5), "€1,234.50");
});
