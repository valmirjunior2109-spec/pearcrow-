import type { Locale } from "../i18n";
import { CHECK_TEXT } from "./text";
import type { CheckResult } from "./types";

/**
 * O relatório de exemplo (/check/example e /pt/check/example): o que o teste devolveu de verdade em 21 de dezembro de
 * 2026 para o nosso app de demonstração (/demo/bugs, com bugs de propósito). Fica no código, e não no banco, para a
 * página ser estática e nunca sumir. Só as verificações com falha e as páginas do app de demonstração: as outras 12
 * verificações passaram. Se /demo/bugs mudar, rode o teste de novo e troque os dados daqui.
 */

export const EXAMPLE_REPORT_PATH = "/check/example";
export const EXAMPLE_CREATED_AT = "2026-12-21T23:20:59Z";
export const EXAMPLE_PASSED = 12;

const APP = "https://pearcrow.com/demo/bugs";

export function exampleResult(locale: Locale): CheckResult {
  const t = CHECK_TEXT[locale];
  const fail = (id: "js_errors" | "network" | "links" | "pages", items: string[]) => ({ id, label: "", verdict: "fail" as const, detail: "", items });
  return {
    finalUrl: APP,
    summary: { pass: EXAMPLE_PASSED, warn: 0, fail: 5 },
    checks: [
      fail("js_errors", ["Cannot read properties of undefined (reading 'plan')"]),
      fail("network", ["HTTP 401 · pearcrow.com/api/demo/notes", "HTTP 404 · pearcrow.com/demo/bugs/pricing"]),
      fail("links", ["HTTP 404 · pearcrow.com/demo/bugs/pricing"]),
      fail("pages", [`${t.pageNotFound} · pearcrow.com/demo/bugs/pricing`]),
    ],
    pages: [
      { url: APP, kind: "start", status: 200, loadMs: 1468, jsErrors: 0, notFound: false },
      { url: `${APP}/pricing`, kind: "linked", status: 404, loadMs: 637, jsErrors: 0, notFound: true },
      { url: `${APP}/dashboard`, kind: "linked", status: 200, loadMs: 594, jsErrors: 1, notFound: false },
    ],
    meta: { title: "Acme Notes", description: null, durationMs: 100335 },
  };
}
