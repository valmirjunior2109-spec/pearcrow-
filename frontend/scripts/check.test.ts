import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { buildIssues, countIssues, isFixable, isNewBreak, problemCount, publicSummary, retested } from "../src/lib/check/issues";
import { exampleResult } from "../src/lib/check/example";
import { defaultOrder } from "../src/lib/check/explore";
import { buildResult, isDownload, newPace, probeAll } from "../src/lib/check/run";
import { findSecrets, isEnvFile, missingSecurityHeaders, weakCookies } from "../src/lib/check/security";
import type { CheckReport, CheckResult } from "../src/lib/check/types";
import { lockReport } from "../src/lib/check/unlock";

// chaves falsas, montadas em partes para nenhum scanner de repositório confundir com uma de verdade
const RANDOM = "a8Kd02mZq7Xv5Lp9Rt3Wy6Bn";
const jwt = (role: string) => `${Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url")}.${Buffer.from(JSON.stringify({ iss: "supabase", role })).toString("base64url")}.${RANDOM}${RANDOM}`;

test("acha chaves secretas e devolve só o tipo", () => {
  const key = ["sk", "live", RANDOM].join("_");
  const found = findSecrets(`const a="${key}";const b="${jwt("service_role")}"`);
  assert.deepEqual(found, ["Stripe (sk_live)", "Supabase (service_role)"]);
  assert.ok(!JSON.stringify(found).includes(RANDOM));
});

test("não acusa chaves públicas nem exemplos", () => {
  const text = [jwt("anon"), ["pk", "live", RANDOM].join("_"), `AIza${RANDOM}`, `sb_publishable_${RANDOM}`, `sk_live_${"x".repeat(24)}`, `sk_live_${"0".repeat(24)}`, "postgres://user:password@localhost:5432/db", "-----BEGIN PRIVATE KEY-----"].join(" ");
  assert.deepEqual(findSecrets(text), []);
});

test(".env: só com variável privada", () => {
  assert.equal(isEnvFile("DATABASE_URL=abc\n"), true);
  assert.equal(isEnvFile("NEXT_PUBLIC_URL=abc\nVITE_KEY=1\nNODE_ENV=production"), false);
  assert.equal(isEnvFile("<!doctype html>"), false);
});

test("headers e cookies", () => {
  assert.equal(missingSecurityHeaders({}, true).length, 4);
  assert.deepEqual(missingSecurityHeaders({ "content-security-policy": "frame-ancestors 'none'", "strict-transport-security": "max-age=1", "x-content-type-options": "nosniff" }, true), []);
  assert.deepEqual(weakCookies("session_id=1; Path=/\ntheme=dark\ncsrf_token=1; Secure\nsid=2; HttpOnly; Secure", true), [{ name: "session_id", missing: ["HttpOnly", "Secure"] }]);
});

const result: CheckResult = {
  finalUrl: "https://app.example.com/",
  summary: { pass: 0, warn: 1, fail: 2 },
  checks: [
    { id: "js_errors", label: "", verdict: "fail", detail: "", items: ["TypeError: x"] },
    { id: "secrets", label: "", verdict: "fail", detail: "", items: ["Stripe (sk_live) · app.example.com/a.js", "OpenAI (sk-proj) · app.example.com/a.js"] },
    { id: "security_headers", label: "", verdict: "warn", detail: "", items: ["Content-Security-Policy"] },
  ],
  pages: [],
  meta: { title: null, description: null, durationMs: 1 },
};

test("relatório: segurança primeiro, aviso não conta como problema, e o resumo público não fala de segurança", () => {
  const issues = buildIssues(result, "pt");
  assert.deepEqual(issues.map((i) => i.kind), ["security", "security", "crash", "security"]);
  const counts = countIssues(issues);
  assert.deepEqual(counts, { security: 2, crash: 1, request: 0, page: 0, other: 1 });
  assert.equal(problemCount(counts), 3);
  assert.equal(issues.filter(isFixable).length, 4);
  assert.ok(!("security" in publicSummary(counts)));
});

test("relatório trancado: mostra o tipo da chave, esconde o arquivo", () => {
  const report = { id: "x", url: result.finalUrl, status: "done", createdAt: "", error: null, screenshots: null, result } as CheckReport;
  const locked = lockReport(report, "en");
  assert.equal(locked.locked, true);
  assert.equal(locked.preview?.example?.kind, "security");
  assert.match(locked.preview?.hidden[0].title ?? "", /OpenAI/);
  assert.ok(!JSON.stringify(locked.preview?.hidden).includes("a.js"));
  assert.ok(!JSON.stringify(locked.result?.checks).includes("OpenAI"));
});

const step = (label: string, extra = {}) => ({ kind: "button" as const, label, route: "/shop", ...extra });
const used: CheckResult = {
  ...result,
  checks: [],
  actions: {
    screens: 1,
    ai: false,
    complete: true,
    steps: [
      step("Buy", { problem: { kind: "js", text: "TypeError: boom" }, confirmed: true }),
      step("Buy again", { problem: { kind: "js", text: "TypeError: boom" }, confirmed: true }),
      step("Search", { problem: { kind: "request", text: "HTTP 500 · app.example.com/api" }, confirmed: false }),
      step("Dead", { inert: true }),
      step("Save", { blocked: true }),
    ],
  },
};

test("agente: a mesma quebra aparece uma vez, a não confirmada é aviso, e um envio bloqueado não é quebra", () => {
  const issues = buildIssues(used, "pt");
  assert.deepEqual(issues.map((i) => [i.kind, i.route]), [["crash", "/shop"], ["other", "/shop"], ["other", "/shop"]]);
  assert.match(issues[0].title, /Buy/);
  assert.equal(problemCount(countIssues(issues)), 1);
});

test("relatório trancado não entrega os passos do agente", () => {
  const two = { ...used, checks: result.checks };
  const locked = lockReport({ id: "x", url: "https://a.example.com", status: "done", createdAt: "", error: null, screenshots: null, result: two } as CheckReport, "en");
  assert.equal(locked.locked, true);
  assert.deepEqual(locked.result?.actions?.steps, []);
});

test("sem a IA, os campos vêm antes do botão que envia", () => {
  assert.deepEqual(defaultOrder([{ index: 0, kind: "link", label: "Blog" }, { index: 1, kind: "button", label: "Save" }, { index: 2, kind: "input", label: "Name" }]), [2, 1, 0]);
});

const report = (r: CheckResult) => ({ id: "x", url: r.finalUrl, status: "done", createdAt: "", error: null, screenshots: null, result: r }) as CheckReport;
const withSteps = (steps: NonNullable<CheckResult["actions"]>["steps"], extra = {}): CheckResult => ({ ...result, checks: [], actions: { screens: 1, ai: false, complete: true, steps, ...extra } });
const boom = (text: string) => ({ problem: { kind: "js" as const, text }, confirmed: true });

test("cobrança: 1 problema sai de graça e inteiro, mesmo com avisos; 2 trancam", () => {
  const one = lockReport(report(withSteps([step("Buy", boom("a")), step("Dead", { inert: true })])), "pt");
  assert.equal(one.locked, undefined);
  assert.equal(one.result?.actions?.steps.length, 2);
  assert.equal(lockReport(report(withSteps([step("Buy", boom("a")), step("Pay", boom("b"))])), "pt").locked, true);
});

test("monitor: só avisa do que funcionava, ou não existia, no dia anterior", () => {
  const now = withSteps([step("Buy", boom("a"))]);
  const [issue] = buildIssues(now, "pt");
  assert.equal(isNewBreak(issue, now, withSteps([step("Buy")])), true);
  assert.equal(isNewBreak(issue, now, withSteps([step("Other")])), true);
  assert.equal(isNewBreak(issue, now, withSteps([step("Buy", boom("z"))])), false);
  assert.equal(isNewBreak(issue, now, withSteps([step("Other")], { complete: false })), false);
  assert.equal(isNewBreak(issue, now, { ...now, actions: undefined }), false);
});

test("reteste: só conta como corrigido o que foi testado de novo", () => {
  const before = withSteps([step("Buy", boom("a"))], { login: "ok" });
  const issues = buildIssues(before, "pt");
  assert.equal(retested(issues, before, withSteps([step("Other")])).length, 0);
  assert.equal(retested(issues, before, withSteps([step("Buy")], { login: "ok" })).length, 1);
});

test("o relatório de exemplo mostra os mesmos problemas nos dois idiomas", () => {
  for (const locale of ["en", "pt"] as const) {
    const counts = countIssues(buildIssues(exampleResult(locale), locale));
    assert.deepEqual(counts, { security: 0, crash: 1, request: 0, page: 1, other: 1 });
  }
});

/** Um site que funciona, mas responde 429 depois de `burst` pedidos seguidos, até ficar `coolMs` sem receber nenhum. */
async function rateLimited(burst: number, coolMs: number, run: (origin: string, hits: () => number) => Promise<void>) {
  let recent = 0;
  let last = 0;
  let hits = 0;
  const server = createServer((request, response) => {
    hits += 1;
    if (Date.now() - last >= coolMs) recent = 0;
    last = Date.now();
    recent += 1;
    response.statusCode = recent > burst ? 429 : request.url === "/gone" ? 404 : 200;
    if (response.statusCode === 429) response.setHeader("retry-after", "1");
    response.end();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, () => hits);
  } finally {
    server.close();
  }
}

test("429: o teste vai mais devagar, confere o link de novo e ainda acha o que está quebrado", async () => {
  await rateLimited(3, 600, async (origin) => {
    const urls = ["/a", "/b", "/c", "/d", "/gone"].map((path) => origin + path);
    const results = await probeAll(urls, newPace(), Date.now() + 20000);
    assert.equal(results.length, 5);
    assert.deepEqual(results.filter((r) => r.status !== 200).map((r) => [r.url, r.status]), [[`${origin}/gone`, 404]]);
  });
});

test("429: se o site continua limitando, o teste para de pedir", async () => {
  await rateLimited(0, 0, async (origin, hits) => {
    const urls = Array.from({ length: 25 }, (_, i) => `${origin}/${i}`);
    const results = await probeAll(urls, newPace(), Date.now() + 20000);
    assert.equal(results.length, 25);
    assert.ok(results.every((r) => r.status === 429));
    assert.ok(hits() <= 7, `${hits()} pedidos`);
  });
});

const visit = (path: string, kind: "start" | "linked", status: number) => ({ url: `https://app.example.com${path}`, kind, status, loadMs: 1, jsErrors: 0, notFound: false });
const built = (pages: ReturnType<typeof visit>[], links: [string, number][], failed: string[] = []) =>
  buildResult({
    target: new URL("https://app.example.com/"),
    finalUrl: "https://app.example.com/",
    facts: { title: "a", description: "b", ogImage: true, viewport: true, notFound: false, links: [] },
    pages,
    logs: [{ jsErrors: [], consoleErrors: [], failed: failed.map((reason) => ({ url: "https://app.example.com/api", reason, sameOrigin: true, server: false })), insecure: [], reloading: false, requests: 0, blockedWrites: 0, dialogs: 0, limited: 0 }],
    startStatus: pages[0].status,
    startLoadMs: 1,
    mobileOverflow: false,
    linkResults: links.map(([path, status]) => ({ url: `https://app.example.com${path}`, status })),
    durationMs: 1,
  });

test("429 não é problema: nem em página, nem em link, nem em requisição, e o relatório não tranca", () => {
  const limited = built([visit("/", "start", 200), visit("/x", "linked", 429), visit("/y", "linked", 200)], [["/z", 429], ["/w", 200]], ["HTTP 429"]);
  assert.equal(limited.summary.fail, 0);
  assert.equal(problemCount(countIssues(buildIssues(limited, "en"))), 0);
  assert.match(limited.checks.find((c) => c.id === "links")!.detail, /All 1 internal.*1 not checked.*429/);
  assert.match(limited.checks.find((c) => c.id === "network")!.detail, /429/);
  assert.equal(built([visit("/", "start", 200), visit("/x", "linked", 429)], [["/z", 429]]).checks.find((c) => c.id === "links")!.verdict, "skip");

  // um relatório antigo, gravado com o 429 como falha, também deixa de contar
  const old: CheckResult = { ...limited, checks: [{ id: "links", label: "", verdict: "fail", detail: "", items: ["HTTP 429 · app.example.com/a", "HTTP 404 · app.example.com/b"] }, { id: "pages", label: "", verdict: "fail", detail: "", items: ["HTTP 429 · app.example.com/c"] }] };
  assert.deepEqual(buildIssues(old, "en").map((i) => i.route), ["/b"]);
});

test("429 na primeira página: um aviso, não um problema do app", () => {
  const issues = buildIssues(built([visit("/", "start", 429)], []), "en");
  assert.deepEqual(issues.map((i) => [i.source, i.kind, i.severity]), [["loads", "other", "warn"]]);
});

test("reteste: um 404 que agora respondeu 429 não conta como corrigido", () => {
  const before = built([visit("/", "start", 200)], [["/a", 404], ["/b", 404]]);
  const now = built([visit("/", "start", 200)], [["/a", 429], ["/b", 200]]);
  assert.deepEqual(retested(buildIssues(before, "en"), before, now).map((i) => i.route), ["/b"]);
});

const failedRequests = (...items: string[]): CheckResult => ({ ...result, checks: [{ id: "network", label: "", verdict: "warn", detail: "", items }] });

test("serviço externo que falha é aviso: não conta como problema nem tranca o relatório", () => {
  const external = failedRequests("net::ERR_CONNECTION_CLOSED · cdn.example.net/a.png", "HTTP 404 · widget.example.org/w.js", "HTTP 400 · notsupabase.co/x");
  const issues = buildIssues(external, "en");
  assert.deepEqual(issues.map((i) => [i.kind, i.severity]), [["other", "warn"], ["other", "warn"], ["other", "warn"]]);
  assert.equal(problemCount(countIssues(issues)), 0);
  assert.equal(lockReport(report(external), "en").locked, undefined);
});

test("backend do app em outro domínio continua contando como problema", () => {
  const backend = failedRequests("HTTP 400 · abc.supabase.co/rest/v1/notes?select=x", "HTTP 404 · api.example.com/v1", "net::ERR_FAILED · firestore.googleapis.com/x", "HTTP 503 · other.example.net/api");
  assert.equal(problemCount(countIssues(buildIssues(backend, "en"))), 4);
  assert.equal(lockReport(report(backend), "en").locked, true);
});

const checked = (items: Partial<Record<"network" | "links" | "pages", string[]>>): CheckResult => ({
  ...result,
  checks: (Object.keys(items) as ("network" | "links" | "pages")[]).map((id) => ({ id, label: "", verdict: "fail" as const, detail: "", items: items[id] })),
});

test("uma página quebrada é um problema só, mesmo vista como link, página e requisição, e não tranca o relatório", () => {
  const one = checked({
    network: ["HTTP 404 · app.example.com/pricing?_rsc=B8Snt"],
    links: ["HTTP 404 · app.example.com/pricing"],
    pages: ['Shows "not found" · app.example.com/pricing/'],
  });
  const issues = buildIssues(one, "en");
  assert.deepEqual(issues.map((i) => [i.source, i.kind, i.route, i.evidence.length]), [["pages", "page", "/pricing/", 3]]);
  assert.match(issues[0].description, /counts as one problem/);
  assert.equal(lockReport(report(one), "en").locked, undefined);
});

test("páginas diferentes, ou a mesma com outra query, continuam separadas", () => {
  const two = checked({ links: ["HTTP 404 · app.example.com/p?id=1", "HTTP 404 · app.example.com/p?id=2"], pages: ["HTTP 500 · app.example.com/q"], network: ["HTTP 500 · app.example.com/api/a", "HTTP 404 · api.example.com/q"] });
  assert.equal(lockReport(report(two), "en").locked, true);
  assert.deepEqual(buildIssues(two, "en").map((i) => i.source), ["network", "network", "pages", "links"]);
});

test("um link de download não é uma página quebrada", () => {
  assert.equal(isDownload(200, { "content-disposition": 'attachment; filename="app.exe"' }), true);
  assert.equal(isDownload(200, { "content-type": "application/octet-stream" }), true);
  assert.equal(isDownload(200, { "content-type": "text/html; charset=utf-8" }), false);
  assert.equal(isDownload(200, { "content-type": "application/xhtml+xml" }), false);
  assert.equal(isDownload(404, { "content-type": "application/octet-stream" }), false);
});
