import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import test, { after, before, beforeEach } from "node:test";

/** Um Stripe e um Supabase de mentira na mesma porta: a volta do pagamento, sem rede e sem dinheiro. */
const CHECK = "8e8c7bab-49d7-47f7-b345-48d168dd4d41";
const SESSION = "cs_test_abcdefghij1234";
let server: Server;
let stripeStatus = 200;
let dbStatus = 204;
let session: Record<string, unknown> = {};
let saved: string[] = [];

type Unlock = typeof import("../src/lib/server/unlock");
let unlock: Unlock;

before(async () => {
  server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      response.setHeader("content-type", "application/json");
      if (request.url?.startsWith("/v1/checkout/sessions/")) {
        response.statusCode = stripeStatus;
        response.setHeader("stripe-should-retry", "false");
        return response.end(JSON.stringify(stripeStatus === 200 ? session : { error: { type: "api_error", message: "fake" } }));
      }
      if (request.method === "PATCH" && request.url?.startsWith("/rest/v1/app_checks")) {
        if (dbStatus < 300) saved.push(body);
        response.statusCode = dbStatus;
        return response.end(dbStatus < 300 ? undefined : '{"message":"fake"}');
      }
      response.statusCode = 500;
      response.end("{}");
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  Object.assign(process.env, { STRIPE_API_BASE: base, STRIPE_SECRET_KEY: "sk_test_fake", SUPABASE_URL: base, SUPABASE_SERVICE_ROLE_KEY: "fake" });
  delete process.env.RESEND_API_KEY;
  unlock = await import("../src/lib/server/unlock");
});
after(() => server.close());
beforeEach(() => {
  stripeStatus = 200;
  dbStatus = 204;
  saved = [];
  session = { id: SESSION, object: "checkout.session", mode: "payment", status: "complete", payment_status: "paid", created: Math.floor(Date.now() / 1000), currency: "usd", customer_details: null, metadata: { product: "report_unlock", check_id: CHECK, locale: "en" } };
});

test("pagou: o relatório abre e o banco guarda a sessão", async () => {
  assert.equal(await unlock.confirmUnlockSession(CHECK, SESSION), "paid");
  assert.equal(saved.length, 1);
  assert.match(saved[0], new RegExp(SESSION));
});

test("Stripe ou banco fora do ar por um instante: confere de novo, nunca diz que não pagou", async () => {
  stripeStatus = 500;
  assert.equal(await unlock.confirmUnlockSession(CHECK, SESSION), "checking");
  stripeStatus = 200;
  dbStatus = 500;
  assert.equal(await unlock.confirmUnlockSession(CHECK, SESSION), "checking");
  assert.equal(saved.length, 0);
});

test("boleto gerado e ainda não pago: espera, sem abrir; vencido, volta a oferecer o pagamento", async () => {
  session.payment_status = "unpaid";
  assert.equal(await unlock.confirmUnlockSession(CHECK, SESSION), "processing");
  session.created = Math.floor(Date.now() / 1000) - 11 * 86400;
  assert.equal(await unlock.confirmUnlockSession(CHECK, SESSION), null);
  assert.equal(saved.length, 0);
});

test("não abre com pagamento de outro relatório, de outro produto, abandonado ou inventado", async () => {
  assert.equal(await unlock.confirmUnlockSession("1ae80231-c7d1-4b4e-89b2-a78c88a98fe7", SESSION), null);
  session.metadata = { product: "founding_customers", check_id: CHECK };
  assert.equal(await unlock.confirmUnlockSession(CHECK, SESSION), null);
  Object.assign(session, { metadata: { product: "report_unlock", check_id: CHECK }, status: "open", payment_status: "unpaid" });
  assert.equal(await unlock.confirmUnlockSession(CHECK, SESSION), null);
  stripeStatus = 404;
  assert.equal(await unlock.confirmUnlockSession(CHECK, SESSION), null);
  assert.equal(await unlock.confirmUnlockSession(CHECK, "x"), null);
  assert.equal(saved.length, 0);
});
