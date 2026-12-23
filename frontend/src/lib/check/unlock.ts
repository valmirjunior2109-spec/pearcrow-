import type { Locale } from "../i18n";
import { buildIssues, countIssues, isProblem, type CheckIssue, type IssueCounts, type IssueKind, type IssueSeverity } from "./issues";
import type { CheckReport } from "./types";

/**
 * O relatório completo pago. O resumo do teste é grátis (quantos problemas, de que tipo e um deles inteiro);
 * os detalhes dos outros, a evidência e o prompt para o agente saem só depois de um pagamento único.
 * Nada de import do Node: o servidor tranca o relatório e o navegador mostra a versão trancada.
 */

/**
 * O preço do relatório completo, por idioma, na menor unidade da moeda (o Checkout do Stripe cria o item com este valor).
 * O site em português cobra em reais (sem IOF nem cartão internacional para quem está no Brasil); o inglês cobra em dólar,
 * e o Adaptive Pricing do Stripe mostra o valor na moeda local de quem paga (euro, libra etc.) quando dá.
 */
export const REPORT_UNLOCK_PRICES = {
  en: { amount: 2900, currency: "usd", label: "US$ 29" },
  pt: { amount: 14900, currency: "brl", label: "R$ 149" },
} as const satisfies Record<Locale, { amount: number; currency: string; label: string }>;

export const reportUnlockPrice = (locale: Locale) => REPORT_UNLOCK_PRICES[locale];

/** O metadata que separa este pagamento de qualquer outra compra da mesma conta do Stripe. */
export const REPORT_UNLOCK_PRODUCT = "report_unlock";

/** Na volta do Checkout, o relatório recebe ?unlock=<id da sessão> e o servidor confere o pagamento. */
export const UNLOCK_PARAM = "unlock";

/** Um problema trancado: só o tipo e a gravidade. Nos de segurança, também o título: quem tem uma chave vazada precisa saber já. */
export interface LockedIssue {
  kind: IssueKind;
  severity: IssueSeverity;
  title?: string;
}

/** O que o relatório trancado mostra no lugar da lista inteira. */
export interface LockedPreview {
  counts: IssueCounts;
  /** O problema mostrado inteiro, de graça: o mais grave. */
  example: CheckIssue | null;
  hidden: LockedIssue[];
}

/** Os problemas que vão para o resumo grátis e os que ficam trancados. */
export function splitIssues(issues: CheckIssue[]): { example: CheckIssue | null; hidden: CheckIssue[] } {
  const [example = null, ...hidden] = issues;
  return { example, hidden };
}

/**
 * Tranca só quando há algo de valor para trancar: pelo menos um problema de verdade (crash, requisição, página ou falha de segurança)
 * além do exemplo. Um relatório limpo, ou com um problema só, sai inteiro de graça.
 */
export function shouldLock(issues: CheckIssue[]): boolean {
  return splitIssues(issues).hidden.some(isProblem);
}

/**
 * A versão do relatório que a API devolve sem pagamento: o resultado perde os detalhes (mensagens, URLs das páginas,
 * evidência) e ganha o resumo (contagens, o exemplo e o tipo de cada problema trancado).
 */
export function lockReport(report: CheckReport, locale: Locale): CheckReport {
  if (report.status !== "done" || !report.result) return report;
  const issues = buildIssues(report.result, locale);
  if (!shouldLock(issues)) return report;
  const { example, hidden } = splitIssues(issues);
  return {
    ...report,
    locked: true,
    // o replay em GIF é do relatório completo; as capturas do desktop e do celular continuam grátis
    screenshots: report.screenshots ? { desktop: report.screenshots.desktop, mobile: report.screenshots.mobile } : null,
    preview: { counts: countIssues(issues), example, hidden: hidden.map(({ kind, severity, title }) => ({ kind, severity, ...(kind === "security" && { title }) })) },
    result: {
      ...report.result,
      checks: report.result.checks.map(({ id, label, verdict }) => ({ id, label, verdict, detail: "" })),
      pages: [],
      limited: undefined,
      // trancado: só quanto o agente andou, não os passos
      ...(report.result.actions && { actions: { ...report.result.actions, steps: [] } }),
    },
  };
}
