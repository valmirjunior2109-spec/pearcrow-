import assert from "node:assert/strict";
import test, { afterEach, beforeEach } from "node:test";

import { sendReportEmail } from "../src/lib/server/report-email";

const CHECK = "8e8c7bab-49d7-47f7-b345-48d168dd4d41";
const realFetch = globalThis.fetch;
let sent: { headers: Record<string, string>; body: Record<string, unknown> }[] = [];
let status = 200;

beforeEach(() => {
  process.env.RESEND_API_KEY = "re_test";
  sent = [];
  status = 200;
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    sent.push({ headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
    return new Response("{}", { status });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const session = (extra: Record<string, unknown> = {}) =>
  ({ id: "cs_test_1", currency: "usd", customer_details: { email: "buyer@example.com" }, metadata: { locale: "en", app_host: "app.example.com" }, ...extra }) as unknown as Parameters<typeof sendReportEmail>[0];

test("sends the report link to the buyer, once per payment", async () => {
  assert.equal(await sendReportEmail(session(), CHECK), true);
  const [{ headers, body }] = sent;
  assert.deepEqual(body.to, ["buyer@example.com"]);
  assert.match(String(body.subject), /app\.example\.com/);
  assert.match(String(body.text), new RegExp(`/check/${CHECK}`));
  assert.doesNotMatch(String(body.text), /\/pt\/check/);
  assert.equal(headers["idempotency-key"], "report-cs_test_1");
});

test("Portuguese buyers get the Portuguese email, also in sessions created before the locale metadata", async () => {
  await sendReportEmail(session({ metadata: { locale: "pt", app_host: "app.example.com" } }), CHECK);
  await sendReportEmail(session({ currency: "brl", metadata: {} }), CHECK);
  for (const { body } of sent) {
    assert.match(String(body.subject), /^Seu relatório completo/);
    assert.match(String(body.text), /\/pt\/check\//);
  }
});

test("no email address, no Resend key or a Resend failure never throws", async () => {
  assert.equal(await sendReportEmail(session({ customer_details: null }), CHECK), false);
  assert.equal(sent.length, 0);
  status = 500;
  assert.equal(await sendReportEmail(session(), CHECK), false);
  delete process.env.RESEND_API_KEY;
  assert.equal(await sendReportEmail(session(), CHECK), false);
});
