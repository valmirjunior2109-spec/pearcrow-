import assert from "node:assert/strict";
import test from "node:test";
import { buildIssues, countIssues, isFixable, problemCount, publicSummary } from "../src/lib/check/issues";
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
