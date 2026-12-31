import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { afterEach, beforeEach } from "node:test";

process.env.SUPABASE_URL = "http://supabase.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role";
delete process.env.RESEND_API_KEY;

import { POST } from "../src/app/api/product-feedback/route";
import { redactProse } from "../src/lib/check/redact";
import { feedbackArea, feedbackHidden } from "../src/lib/product-feedback";
import { feedbackRateKey, parseProductFeedback } from "../src/lib/server/product-feedback";

const base = (extra: Record<string, unknown> = {}) => ({ id: randomUUID(), category: "general", message: "Works well", area: "home", screen: "desktop", website: "", elapsedMs: 9000, ...extra });
const parsed = (extra: Record<string, unknown>) => {
  const result = parseProductFeedback(base(extra));
  assert.ok(result.ok, JSON.stringify(result));
  return result.value;
};
const code = (extra: Record<string, unknown>) => {
  const result = parseProductFeedback(base(extra));
  return result.ok ? null : result.code;
};

// o Supabase de mentira: guarda o que a rota mandou e devolve a resposta combinada
const realFetch = globalThis.fetch;
let calls: { url: string; body: Record<string, unknown> }[] = [];
let reply: { status: number; body: unknown } = { status: 200, body: "saved" };
beforeEach(() => {
  calls = [];
  reply = { status: 200, body: "saved" };
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), body: JSON.parse(String(init?.body)) });
    return Response.json(reply.body, { status: reply.status });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});
const send = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request("https://pearcrow.com/api/product-feedback", { method: "POST", headers: { "content-type": "application/json", host: "pearcrow.com", origin: "https://pearcrow.com", "x-real-ip": "203.0.113.7", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));

test("feedback: as quatro categorias passam", () => {
  assert.equal(parsed({ category: "experience", rating: 5, message: undefined }).message, null);
  assert.deepEqual([parsed({ category: "problem", severity: "critical", context: "On Safari" })].map((v) => [v.severity, v.context]), [["critical", "On Safari"]]);
  assert.equal(parsed({ category: "suggestion", context: "Saves time" }).context, "Saves time");
  assert.equal(parsed({}).message, "Works well");
});

test("feedback: recusa campos inválidos, trocados de categoria ou desconhecidos", () => {
  assert.equal(code({ category: "spam" }), "INVALID_CATEGORY");
  for (const rating of [undefined, 0, 6, 4.5, "5", null]) assert.equal(code({ category: "experience", rating }), "INVALID_RATING");
  for (const message of ["", "  \n ", undefined, "\u0000\u0007"]) assert.equal(code({ message }), "INVALID_MESSAGE");
  assert.equal(code({ message: { $ne: 1 } }), "INVALID_MESSAGE");
  assert.equal(code({ message: "a".repeat(4001) }), "INVALID_MESSAGE");
  assert.equal(code({ category: "problem", context: "a".repeat(2001) }), "INVALID_CONTEXT");
  assert.equal(code({ category: "problem", severity: "urgent" }), "INVALID_SEVERITY");
  assert.equal(code({ rating: 5 }), "BAD_REQUEST");
  assert.equal(code({ category: "suggestion", severity: "low" }), "BAD_REQUEST");
  for (const key of ["email", "url", "userAgent", "cookies"]) assert.equal(code({ [key]: "x" }), "BAD_REQUEST");
  assert.equal(code({ id: "1" }), "BAD_REQUEST");
});

test("feedback: barra robôs", () => {
  assert.equal(code({ website: "https://spam.example" }), "REJECTED");
  assert.equal(code({ elapsedMs: 200 }), "TOO_FAST");
  assert.equal(code({ elapsedMs: undefined }), "BAD_REQUEST");
});

test("feedback: limpa o texto e tira segredos, sem estragar frases comuns", () => {
  assert.equal(parsed({ message: " a\r\nb\u0000\u202ec \ud800" }).message, "a\nb c");
  const secret = ["sk", "live", "a8Kd02mZq7Xv5Lp9Rt3Wy6Bn"].join("_");
  const text = parsed({ message: `me@example.com https://app.test/cb?token=abc123&x=1 Bearer abc123def456 password: hunter2 ${secret}` }).message!;
  for (const leak of ["me@example.com", "abc123", "hunter2", secret]) assert.ok(!text.includes(leak), `${leak} in ${text}`);
  const plain = "Does it work?No idea. The token authentication and basic functionality are fine. Why?";
  assert.equal(redactProse(plain), plain);
  assert.ok(parsed({ message: "a@b.co ".repeat(571) }).message!.length <= 4000);
});

test("feedback: a página vira uma área fechada, sem id nem endereço", () => {
  const id = randomUUID();
  assert.deepEqual(["/", "/pt", "/check", "/check/signup", `/check/${id}`, `/pt/check/${id}`, `/fix/${id}`, `/monitor/${id}`, "/payment/success", "/privacy", "/constructor"].map(feedbackArea), ["home", "home", "check", "check", "report", "report", "fix", "monitor", "billing", "other", "other"]);
  assert.equal(parsed({ area: `/check/${id}?token=1` }).area, "other");
  assert.equal(parsed({ area: "__proto__" }).area, "other");
  assert.deepEqual(["/admin", "/demo/bugs", "/", "/administer"].map(feedbackHidden), [true, true, false, false]);
});

test("feedback: a chave do limite muda por hora e por IP, e não traz o IP", () => {
  const now = 1_800_000_000_000;
  const key = feedbackRateKey("203.0.113.7", now);
  assert.equal(key, feedbackRateKey("203.0.113.7", now + 1000));
  assert.notEqual(key, feedbackRateKey("203.0.113.7", now + 3_600_000));
  assert.notEqual(key, feedbackRateKey("203.0.113.8", now));
  assert.ok(!key.includes("203"));
});

test("API: grava só os campos previstos, sem IP nem cabeçalhos", async () => {
  const response = await send(base({ category: "problem", severity: "high" }), { cookie: "sid=topsecret", "user-agent": "UA-123", referer: "https://pearcrow.com/check/abc?token=zzz", authorization: "Bearer zzz" });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { status: "received" });
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/rpc\/product_feedback_submit$/);
  assert.deepEqual(Object.keys(calls[0].body).sort(), ["p_area", "p_category", "p_context", "p_id", "p_max_per_key", "p_max_total", "p_message", "p_rate_key", "p_rating", "p_screen", "p_severity"]);
  assert.doesNotMatch(JSON.stringify(calls[0].body), /topsecret|UA-123|zzz|203\.0\.113/);
});

test("API: limite, repetição e falha do banco", async () => {
  reply = { status: 200, body: "duplicate" };
  assert.equal((await send(base())).status, 200);
  reply = { status: 200, body: "rate_limited" };
  assert.equal((await send(base())).status, 429);
  reply = { status: 400, body: { code: "42P01", message: "missing" } };
  const errors = console.error;
  console.error = () => undefined;
  const failed = await send(base());
  console.error = errors;
  assert.equal(failed.status, 503);
  assert.doesNotMatch(await failed.text(), /42P01|missing/);
});

test("API: recusa outro site, outro formato e corpo grande sem chegar ao banco", async () => {
  assert.equal((await send(base(), { origin: "https://evil.example" })).status, 403);
  assert.equal((await send(base(), { "content-type": "text/plain" })).status, 415);
  assert.equal((await send("{broken")).status, 400);
  assert.equal((await send("[]")).status, 400);
  assert.equal((await send(base({ message: "a".repeat(30_000) }))).status, 413);
  const stream = new ReadableStream({ pull: (c) => c.enqueue(new Uint8Array(8192).fill(97)) });
  const endless = new Request("https://pearcrow.com/api/product-feedback", { method: "POST", headers: { "content-type": "application/json" }, body: stream, duplex: "half" } as RequestInit);
  assert.equal((await POST(endless)).status, 413);
  assert.equal(calls.length, 0);
});
