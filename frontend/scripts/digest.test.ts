process.env.SCAN_HASH_SECRET = "test";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Alert } from "../src/lib/agency/calc";
import { digestEmail, UNSUBSCRIBE } from "../src/lib/server/digest";
import { verifySignature } from "../src/lib/server/request";

const agency = { id: "11111111-1111-4111-8111-111111111111", name: "Studio <b>" };
const alert = (severity: string, title: string) => ({ severity, title, detail: "Detail & more", href: "/app/clients/1" }) as Alert;

test("digest: only what needs attention, escaped, with a signed unsubscribe link", () => {
  const mail = digestEmail(agency, [alert("critical", "Acme is losing money"), alert("info", "No costs yet")]);
  assert.equal(mail.subject, "Acme is losing money");
  assert.ok(!mail.text.includes("No costs yet"));
  assert.ok(mail.html.includes("Studio &lt;b&gt;") && mail.html.includes("Detail &amp; more"));
  const link = new URL(mail.headers["List-Unsubscribe"].slice(1, -1));
  assert.equal(link.pathname, "/api/digest/unsubscribe");
  assert.ok(verifySignature(UNSUBSCRIBE, link.searchParams.get("a")!, link.searchParams.get("s")));
  assert.ok(!verifySignature(UNSUBSCRIBE, "22222222-2222-4222-8222-222222222222", link.searchParams.get("s")));
});

test("digest: several alerts are counted in the subject", () => {
  assert.equal(digestEmail(agency, [alert("critical", "a"), alert("warning", "b")]).subject, "2 things are eating into your margins");
});
