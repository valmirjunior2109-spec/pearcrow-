import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test, { afterEach, beforeEach } from "node:test";

process.env.SUPABASE_URL = "https://db.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
process.env.RESEND_API_KEY = "re_test";
process.env.CRON_SECRET ||= "test-secret";

import type { CheckIssue } from "../src/lib/check/issues";
import { createMonitor, sendAlert, setMonitorStatus, type MonitorRow } from "../src/lib/server/monitors";

/** Um PostgREST de mentira: só os filtros que o monitor usa, sobre linhas em memória. */
type Row = Record<string, unknown>;
let tables: Record<string, Row[]> = {};
let mails: { to: string[]; subject: string; text: string; html: string }[] = [];
let mailStatus = 200;
const realFetch = globalThis.fetch;
const TOKEN = "owner-token";
const CHECK = "8e8c7bab-49d7-47f7-b345-48d168dd4d41";

function matches(row: Row, key: string, filter: string): boolean {
  if (key === "or") return true;
  const [, not, op, raw] = /^(not\.)?(eq|neq|gte|lte|lt|ilike)\.(.*)$/s.exec(filter) ?? assert.fail(`filter ${key}=${filter}`);
  const value = String(row[key] ?? "");
  const wanted = op === "ilike" ? raw.replace(/\\(.)/g, "$1").toLowerCase() : raw;
  const ok = { eq: value === wanted, neq: value !== wanted, gte: value >= wanted, lte: value <= wanted, lt: value < wanted, ilike: value.toLowerCase() === wanted }[op as "eq"];
  return not ? !ok : ok;
}

beforeEach(() => {
  mails = [];
  mailStatus = 200;
  tables = {
    app_checks: ["https://one.app/", "https://two.app/"].map((url, i) => ({ id: i ? CHECK.replace("8e8c", "9e8c") : CHECK, url, status: "done", created_at: "2026-12-30T10:00:00Z", result: null, delete_token_hash: createHash("sha256").update(TOKEN).digest("hex") })),
    monitors: [],
    founding_subscriptions: [],
  };
  globalThis.fetch = (async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    if (url.host !== "db.test") {
      mails.push(JSON.parse(String(init.body)));
      return new Response("{}", { status: mailStatus });
    }
    const table = url.pathname.split("/").pop()!;
    const headers = new Headers(init.headers);
    const filters = [...url.searchParams].filter(([key]) => !["select", "limit", "order", "columns"].includes(key));
    let rows = tables[table].filter((row) => filters.every(([key, value]) => matches(row, key, value)));
    if (init.method === "POST") {
      rows = [{ id: `00000000-0000-4000-8000-00000000000${tables[table].length + 1}`, created_at: new Date().toISOString(), ...JSON.parse(String(init.body)) }];
      tables[table].push(...rows);
    }
    if (init.method === "PATCH") rows.forEach((row) => Object.assign(row, JSON.parse(String(init.body))));
    const range = { "content-range": `*/${rows.length}`, "content-type": "application/json" };
    if (init.method === "HEAD") return new Response(null, { status: 200, headers: range });
    const single = headers.get("accept")?.includes("vnd.pgrst.object");
    if (single && !rows.length) return new Response(JSON.stringify({ code: "PGRST116", details: "The result contains 0 rows", message: "" }), { status: 406, headers: range });
    return new Response(JSON.stringify(single ? rows[0] : rows), { status: 200, headers: range });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const ask = (which = 0, email = "me@example.com") => createMonitor({ checkId: String(tables.app_checks[which].id), deleteToken: TOKEN, email, locale: "en", ipHash: "ip" });

test("the first app is free: no payment, and it only starts after the email is confirmed", async () => {
  assert.deepEqual(await ask(), { status: "pending", emailed: true });
  const [monitor] = tables.monitors;
  assert.equal(monitor.status, "pending");
  assert.match(mails[0].text, /a=confirm/);
  assert.match(mails[0].text, /a=stop/, "quem nunca recebe um alerta também consegue parar");
  assert.equal((await setMonitorStatus(String(monitor.id), "confirm"))?.status, "active");
  assert.equal(monitor.status, "active");
});

test("asking again within the hour doesn't send a second email; a failed send can be retried", async () => {
  await ask();
  assert.deepEqual(await ask(), { status: "pending", emailed: true });
  assert.equal(mails.length, 1);

  tables.monitors = [];
  mailStatus = 500;
  assert.deepEqual(await ask(), { status: "pending", emailed: false });
  mailStatus = 200;
  assert.deepEqual(await ask(), { status: "pending", emailed: true });
  assert.equal(mails.length, 3);
});

test("one free app per email: the second is refused when asked and when confirmed", async () => {
  await ask(0);
  await ask(1);
  const [one, two] = tables.monitors;
  await setMonitorStatus(String(one.id), "confirm");
  assert.equal((await setMonitorStatus(String(two.id), "confirm"))?.status, "limit");
  assert.equal(two.status, "pending");
  assert.deepEqual(await ask(1), { status: "limit" });
  await setMonitorStatus(String(one.id), "stop");
  assert.equal((await setMonitorStatus(String(two.id), "confirm"))?.status, "active");
});

test("a paid subscription still covers more than one app", async () => {
  tables.founding_subscriptions = [{ email: "me@example.com", status: "active" }];
  await ask(0);
  await setMonitorStatus(String(tables.monitors[0].id), "confirm");
  assert.equal((await ask(1)).status, "pending");
  assert.equal((await setMonitorStatus(String(tables.monitors[1].id), "confirm"))?.status, "active");
});

test("only whoever ran the check can monitor it", async () => {
  assert.deepEqual(await createMonitor({ checkId: CHECK, deleteToken: "other", email: "me@example.com", locale: "en", ipHash: "ip" }), { status: "forbidden" });
  assert.equal(tables.monitors.length, 0);
});

test("the alert carries the fix prompt, escaped, with only the new problems", async () => {
  const issue = { key: "k", kind: "request", severity: "fail", title: "POST /api/pay → 500 <b>", route: "/pricing", evidence: ["POST /api/pay → 500"], steps: [], source: "requests" } as unknown as CheckIssue;
  const monitor: MonitorRow = { id: CHECK, url: "https://one.app/", email: "me@example.com", locale: "pt", status: "active", baseline_check_id: null, running_check_id: null };
  assert.equal(await sendAlert(monitor, [issue], { id: CHECK, url: "https://one.app/", createdAt: "2026-12-30T10:00:00Z" }, CHECK), true);
  const [mail] = mails;
  assert.match(mail.text, /Cole isto no Claude Code/);
  assert.match(mail.text, /### 1\./);
  assert.doesNotMatch(mail.text, /### 2\./);
  assert.match(mail.text, /a=stop/);
  assert.doesNotMatch(mail.html, /<b>/);
});
