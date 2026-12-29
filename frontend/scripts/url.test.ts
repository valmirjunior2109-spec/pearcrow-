import assert from "node:assert/strict";
import { test } from "node:test";
import { InvalidUrlError, normalizeAppUrl } from "../src/lib/check/url";

const code = (raw: string) => {
  try {
    normalizeAppUrl(raw);
  } catch (error) {
    if (error instanceof InvalidUrlError) return error.code;
    throw error;
  }
  return null;
};

test("aceita o endereço como as pessoas colam", () => {
  for (const raw of ["meuapp.vercel.app", " https://meuapp.vercel.app ", "meu app: https://meuapp.vercel.app!", "<https://meuapp.vercel.app>", "\"meuapp.vercel.app\",", "testa meuapp.vercel.app por favor"]) {
    assert.equal(normalizeAppUrl(raw).href, "https://meuapp.vercel.app/", raw);
  }
  assert.equal(normalizeAppUrl("https://x.app/a?b=1,2").href, "https://x.app/a?b=1,2");
});

test("cada recusa diz o motivo", () => {
  assert.equal(code("localhost:3000"), "URL_LOCAL");
  assert.equal(code("http://localhost"), "URL_LOCAL");
  assert.equal(code("meuapp"), "URL_NO_DOMAIN");
  assert.equal(code("meu app"), "INVALID_URL");
});

test("extrair do texto não abre endereço interno", () => {
  for (const raw of ["veja http://127.0.0.1/admin", "veja http://169.254.169.254/latest", "abre http://db.internal/ aí", "http://user:pw@meuapp.com", "veja http://user:pw@meuapp.com", "fale com eu@meuapp.com"]) {
    assert.ok(code(raw), raw);
  }
});
