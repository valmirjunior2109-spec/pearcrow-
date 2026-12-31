import { agentPrompt, buildIssues, countIssues, problemCount, type CheckIssue, type IssueCounts } from "@/lib/check/issues";
import { CHECK_TEXT } from "@/lib/check/text";
import type { CheckResult } from "@/lib/check/types";
import type { Locale } from "@/lib/i18n";

/**
 * O relatório de exemplo da home. Os achados são de um app fictício (myapp.example.com, um domínio reservado
 * para exemplos), mas o texto do relatório não é escrito à mão: ele sai das mesmas funções que montam o relatório
 * real (CHECK_TEXT → buildIssues → agentPrompt). Assim o exemplo nunca promete um formato que o produto não entrega.
 */

const HOST = "myapp.example.com";
const URL_CHECKED = `https://${HOST}/`;
// fixo (o relatório de exemplo não muda a cada build)
const CREATED_AT = "2026-12-01T14:32:00.000Z";

function sampleResult(locale: Locale): CheckResult {
  const T = CHECK_TEXT[locale];
  const L = T.labels;
  return {
    finalUrl: URL_CHECKED,
    summary: { pass: 7, warn: 0, fail: 3 },
    checks: [
      { id: "loads", label: L.loads, verdict: "pass", detail: T.responded(200) },
      { id: "https", label: L.https, verdict: "pass", detail: T.httpsOk },
      { id: "js_errors", label: L.js_errors, verdict: "fail", detail: T.jsFail(1), items: ["TypeError: Cannot read properties of undefined (reading 'map')"] },
      { id: "console", label: L.console, verdict: "pass", detail: T.consoleOk },
      { id: "network", label: L.network, verdict: "fail", detail: T.networkFail(1), items: [`HTTP 500 · ${HOST}/api/plans`] },
      { id: "links", label: L.links, verdict: "pass", detail: T.linksOk(14, 12) },
      { id: "pages", label: L.pages, verdict: "fail", detail: T.pagesFail(1, 3), items: [`${T.pageNotFound} · ${HOST}/dashboard`] },
      { id: "mobile", label: L.mobile, verdict: "pass", detail: T.mobileOk },
      { id: "speed", label: L.speed, verdict: "pass", detail: T.fast("1.8 s") },
      { id: "preview", label: L.preview, verdict: "pass", detail: T.previewOk },
    ],
    pages: [
      { url: URL_CHECKED, kind: "start", status: 200, loadMs: 1800, jsErrors: 0, notFound: false },
      { url: `https://${HOST}/pricing`, kind: "linked", status: 200, loadMs: 1400, jsErrors: 1, notFound: false },
      { url: `https://${HOST}/dashboard`, kind: "linked", status: 200, loadMs: 1100, jsErrors: 0, notFound: true },
      { url: `https://${HOST}/login`, kind: "linked", status: 200, loadMs: 900, jsErrors: 0, notFound: false },
    ],
    meta: { title: "MyApp", description: null, durationMs: 52000 },
  };
}

export interface SampleReport {
  host: string;
  checks: CheckResult["checks"];
  issues: CheckIssue[];
  counts: IssueCounts;
  problems: number;
  prompt: string;
}

export function sampleReport(locale: Locale): SampleReport {
  const result = sampleResult(locale);
  const issues = buildIssues(result, locale);
  const counts = countIssues(issues);
  return {
    host: HOST,
    checks: result.checks,
    issues,
    counts,
    problems: problemCount(counts),
    prompt: agentPrompt({ url: URL_CHECKED, createdAt: CREATED_AT, issues, locale }),
  };
}
