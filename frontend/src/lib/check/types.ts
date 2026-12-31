import type { LockedPreview } from "./unlock";

/**
 * O formato do teste grátis (/check), dividido entre o servidor (que roda o teste) e o navegador
 * (que mostra o relatório). Nada de import do Node aqui.
 */

export type CheckStatus = "queued" | "running" | "done" | "failed";
export type Verdict = "pass" | "warn" | "fail" | "skip";

export interface CheckItem {
  id: CheckId;
  label: string;
  verdict: Verdict;
  /** Uma frase sobre o resultado. */
  detail: string;
  /** Até alguns exemplos (mensagens de erro, URLs que falharam). */
  items?: string[];
}

export type CheckId = "loads" | "https" | "js_errors" | "console" | "network" | "links" | "pages" | "mobile" | "speed" | "preview" | "secrets" | "exposed_files" | "cors" | "cookies" | "security_headers" | "source_maps" | "actions";

export interface VisitedPage {
  url: string;
  /** Como a página entrou no teste: a URL colada ou um link encontrado nela. */
  kind: "start" | "linked";
  status: number | null;
  loadMs: number | null;
  jsErrors: number;
  notFound: boolean;
  /** A página recarrega sem parar. */
  reloading?: boolean;
  error?: string;
}

export interface ActionProblem {
  kind: "js" | "request" | "notFound" | "blank" | "frozen";
  text: string;
}

/** Uma ação do agente no app: o que ele usou, onde, e o que quebrou. */
export interface ActionStep {
  kind: "link" | "button" | "input";
  label: string;
  route: string;
  problem?: ActionProblem;
  /** Quebrou de novo quando repetido numa aba limpa. */
  confirmed?: boolean;
  /** Enviaria dados: o pedido foi bloqueado. */
  blocked?: boolean;
  /** Um botão que não fez nada visível. */
  inert?: boolean;
}

/** ok = entrou; rejected = a conta não entrou; not_found = sem formulário que dê para usar; captcha = protegido. */
export type LoginOutcome = "ok" | "rejected" | "not_found" | "captcha";

export interface ExploreResult {
  /** Só quando a pessoa informou uma conta de teste. */
  login?: LoginOutcome;
  steps: ActionStep[];
  screens: number;
  /** A IA escolheu o caminho (false = a ordem padrão). */
  ai: boolean;
  /** Usou tudo o que achou; false = o tempo acabou antes. */
  complete: boolean;
}

export interface CheckResult {
  finalUrl: string;
  summary: { pass: number; warn: number; fail: number };
  checks: CheckItem[];
  pages: VisitedPage[];
  /** Endereços não conferidos porque o app limitou o ritmo do teste (HTTP 429). */
  limited?: string[];
  /** O que o agente fez no app (relatórios antigos e os do Monitor não têm). */
  actions?: ExploreResult;
  meta: { title: string | null; description: string | null; durationMs: number };
}

export interface CheckScreenshots {
  desktop?: string;
  mobile?: string;
  /** O replay da visita em GIF animado (data URL): só no relatório completo. */
  replay?: string;
}

/** O que GET /api/check/[id] devolve. */
export interface CheckReport {
  id: string;
  url: string;
  status: CheckStatus;
  createdAt: string;
  error: string | null;
  result: CheckResult | null;
  screenshots: CheckScreenshots | null;
  /** Durante o teste: os passos do agente até agora. */
  progress?: ActionStep[];
  /** O relatório completo já foi pago (ou veio de um Monitor ou do reteste de um relatório pago). */
  unlocked?: boolean;
  /** Relatório trancado: o resultado veio sem detalhes e o resumo está em preview (lib/check/unlock.ts). */
  locked?: boolean;
  preview?: LockedPreview;
  /** Só na volta do Checkout: em que pé está o pagamento. Com "processing" ou "checking", o relatório não pede para pagar de novo. */
  payment?: PaymentState;
}

/**
 * paid: confirmado, o relatório está aberto. processing: a compra foi feita e o dinheiro ainda não caiu (boleto).
 * checking: não deu para conferir agora (o Stripe ou o banco não respondeu); o navegador tenta de novo.
 */
export type PaymentState = "paid" | "processing" | "checking";

export const CHECK_LIMIT_PER_HOUR = 5;

/** Os nomes das verificações em linguagem simples (os números agregados e o relatório). */
export const CHECK_LABELS: Record<CheckId, string> = {
  loads: "the page didn't load",
  https: "not served over HTTPS",
  js_errors: "JavaScript crashes",
  console: "console errors",
  network: "failed requests to the app or its API",
  links: "broken internal links",
  pages: "a key page that didn't open",
  mobile: "layout broken on phones",
  speed: "slow loading",
  preview: "missing link previews",
  secrets: "secret keys exposed in the browser",
  exposed_files: "private files open to anyone",
  cors: "an API that trusts any website",
  cookies: "session cookies without protection",
  security_headers: "missing security headers",
  source_maps: "source code published with the app",
  actions: "something that breaks when used",
};

export const CHECK_LABELS_PT: Record<CheckId, string> = {
  loads: "a página não carregou",
  https: "sem HTTPS",
  js_errors: "erros de JavaScript",
  console: "erros no console",
  network: "requisições que falharam no app ou na API",
  links: "links internos quebrados",
  pages: "uma página importante que não abriu",
  mobile: "layout quebrado no celular",
  speed: "carregamento lento",
  preview: "prévia de link ausente",
  secrets: "chaves secretas expostas no navegador",
  exposed_files: "arquivos privados abertos para qualquer um",
  cors: "uma API que confia em qualquer site",
  cookies: "cookies de sessão sem proteção",
  security_headers: "headers de segurança ausentes",
  source_maps: "código-fonte publicado junto com o app",
  actions: "algo que quebra ao usar",
};

/** O que GET /api/check/stats devolve: só contagens, nada que identifique um app. */
export interface CheckStats {
  checked: number;
  withFailure: number;
  topFailure: { id: CheckId; count: number } | null;
}

/** Abaixo disso, os números não aparecem no site (amostra pequena demais para dizer algo). */
export const STATS_MIN_CHECKS = 25;

/** Onde o navegador de quem criou o teste guarda o token para apagar o relatório. */
export const deleteTokenKey = (id: string) => `pu-check-${id}`;
