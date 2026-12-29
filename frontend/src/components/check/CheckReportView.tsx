"use client";

import { REPORT_UNLOCK_PRICES } from "@/lib/check/price";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bot, Copy, ExternalLink, Lock, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { PixelIcon, PixelLoader, type PixelIconName } from "@/components/ui/Pixel";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { sendFunnelEvent } from "@/lib/funnel";
import { agentPrompt, buildIssues, compareIssues, countIssues, countParts, fixedProblemCount, formatWhen, isFixable, isProblem, problemCount, publicSummary, retested, type CheckIssue } from "@/lib/check/issues";
import { CHECK_TEXT } from "@/lib/check/text";
import { displayUrl, redact } from "@/lib/check/redact";
import { deleteTokenKey, type ActionStep, type CheckItem, type CheckReport, type Verdict } from "@/lib/check/types";
import { FOUNDING_PATH, FOUNDING_TERMS, FOUNDING_TERMS_ANCHOR, FOUNDING_PLAN_ON_SALE, MONITOR_ON_SALE, STILLWORKS_URL } from "@/lib/founding";
import { apiError, localePath, type Locale } from "@/lib/i18n";
import { UNLOCK_PARAM } from "@/lib/check/unlock";
import { CheckIssues } from "./CheckIssues";
import { FixOffer } from "./FixOffer";
import { MonitorOffer } from "./MonitorOffer";
import { CopyButton } from "./CopyButton";
import { PaymentNotice } from "./PaymentNotice";
import { ShareReport } from "./ShareReport";
import { UnlockOffer } from "./UnlockOffer";

/**
 * O relatório do teste grátis: consulta /api/check/[id] até terminar e mostra o resumo, os problemas por
 * tipo (com a evidência já limpa de dados sensíveis), o botão que copia o relatório para o agente de IA,
 * o compartilhamento seguro (só contagens) e, no fim, o convite para o plano pago (Founding).
 *
 * O teste continua o mesmo: só páginas públicas, só leitura. Nada aqui diz que a Pearcrow já verifica
 * fluxos com login, de hora em hora ou depois de cada deploy: isso está em desenvolvimento.
 */

const POLL_MS = 2500;
/** Na volta do Checkout: quantas conferências rápidas antes de avisar que está demorando, e o intervalo depois disso. */
const PAYMENT_FAST_TRIES = 12;
const PAYMENT_SLOW_MS = 15000;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** O link do stillworks (GitHub) a partir do relatório, com a origem marcada. */
const STILLWORKS_LINK = `${STILLWORKS_URL}?utm_source=publishub&utm_medium=check_report&utm_campaign=publishub_check`;

const COPY = {
  en: {
    phases: ["Opening public pages…", "Checking responses…", "Looking for crashes…", "The agent is using your app…"],
    verdict: { fail: "Fail", warn: "Warning", pass: "Pass", skip: "Skipped" } as Record<Verdict, string>,
    checking: "Checking",
    live: "What the agent is doing now",
    did: { link: "Opened", button: "Clicked", input: "Filled in" } as Record<ActionStep["kind"], string>,
    outcome: { ok: "worked", broke: "broke", blocked: "stopped here: it would send data or leave your app", inert: "did nothing" },
    agentTitle: "What the agent did in your app",
    agentLead: (n: number, screens: number) => `${plural(n, "action", "actions")} on ${plural(screens, "screen", "screens")}. Anything that would send or change data was stopped before leaving the browser.`,
    agentPartial: "It ran out of time before using everything it found.",
    login: CHECK_TEXT.en.login,
    recheckLogin: "Checking again only covers the public part, because we didn't save your test account. To test behind the login again, run a new check.",
    takes: "This usually takes one to two minutes. Keep this page open.",
    copied: "Report link copied",
    copyLink: "Copy private report link",
    another: "Check another app",
    recheck: "Check again after fixing",
    rechecking: "Starting…",
    recheckHint: "Fixed something? Run the same check again and see what changed since this one.",
    recheckError: "We couldn't start the check. Please try again.",
    compareTitle: "Compared with your previous check",
    compareWhen: (when: string) => `Previous check: ${when}.`,
    fixedHead: (n: number) => (n === 1 ? "1 problem fixed" : `${n} problems fixed`),
    fixedNone: "Nothing from the previous check is gone yet.",
    winLead: "You found these before your users did, and fixed them.",
    stillThere: (n: number) => `${n} still showing`,
    newOnes: (n: number) => `${n} new since the previous check`,
    sameAsBefore: "Same result as the previous check.",
    deleteError: "We couldn't delete this report. Please try again.",
    deleteConfirm: "Delete this report and its screenshots for good?",
    deleteYes: "Yes, delete it",
    cancel: "Cancel",
    deleteReport: "Delete this report",
    loadError: "We couldn't load this check.",
    deleted: "This report was deleted.",
    deletedText: "The results and screenshots are gone from our servers.",
    newCheck: "Run a new check",
    loading: "Loading…",
    finishError: "We couldn't finish the check.",
    tryAgain: "Try again",
    testedUrl: "URL checked",
    when: "Checked on",
    found: "We found possible problems",
    foundCount: (n: number, parts: string) => `${plural(n, "possible problem", "possible problems")}${parts ? `: ${parts}` : ""}.`,
    foundLead: "Good news: you found it before your users did.",
    clean: "No problems found on the public pages",
    cleanWithNotes: (n: number) => `${plural(n, "other thing is", "other things are")} worth a look below.`,
    honest: "We didn't find problems on the public pages checked in this run. That doesn't guarantee that flows behind a login, forms, checkout or other journeys are working.",
    tiles: { security: "Security", crash: "Crashes", request: "Failed requests", page: "Broken pages" },
    scope: (s: string) => `The check took ${s} s. The agent never sends a form for real, so it stops before finishing a purchase or a sign-up. The security part looks for common mistakes; it isn't a full audit.`,
    agent: "Copy the prompt for your AI tool",
    agentCopied: "Report copied",
    agentFailed: "Couldn't copy automatically. Select the report below and copy it:",
    agentHint: "Paste it into Claude Code, Lovable, Base44, Bolt, Replit, Cursor or v0: it gets each problem, the evidence and where to start, without screenshots or private data.",
    unlockAgent: "Unlock the full report and the agent prompt",
    unlockAgentHint: (n: number) => `Below: the most serious problem in full, free. The other ${n === 1 ? "one" : n} and the prompt to paste into Claude Code, Lovable, Base44, Bolt or Replit are in the full report (${REPORT_UNLOCK_PRICES.en.label}, one-time).`,
    exampleLead: "The most serious problem, in full and free. The others are listed below and open in the full report.",
    privateLink: "Only people with this link can see this report. It isn't listed anywhere and search engines don't index it.",
    issuesTitle: "What we found",
    allChecks: (n: number) => `See all ${n} checks`,
    visitorSees: "What a visitor sees",
    desktopAlt: (h: string) => `Desktop screenshot of ${h}`,
    mobileAlt: (h: string) => `Mobile screenshot of ${h}`,
    replayTitle: "Replay of the visit",
    replayLead: "Every page we opened, in order. A red bar marks the page where something broke.",
    replayAlt: (h: string) => `Animated replay of the pages we opened on ${h}`,
    replayDownload: "Download the GIF",
    desktop: "Desktop, 1280 × 800",
    phone: "Phone, 390 px wide",
    pagesOpened: "Pages we opened in the browser",
    pagesRegion: "Pages opened",
    cols: ["Page", "Status", "Load time", "JS errors"],
    didntLoad: "Didn't load",
    reloads: "Keeps reloading",
    notFound: 'Shows "not found"',
    ctaEyebrow: "Pearcrow Monitor · US$ 19/month",
    ctaTitle: "Don't let your next bug be found by a user.",
    ctaText: [
      "/check is a one-time check of your app's public pages.",
      "The Pearcrow Monitor runs this same check every day, automatically, and emails you only when something new breaks.",
    ],
    founding: "See the Monitor",
    foundingNote: `Charged from the day you subscribe. Cancel yourself anytime; your first payment is refundable on request within ${FOUNDING_TERMS.refundDays} days.`,
    terms: "Terms",
    stillworks: "See stillworks on GitHub",
    stillworksText: "Build with Claude Code or Cursor? stillworks, free and open source, checks every change on your machine before you deploy (npx stillworks dev), and your agent can write the journeys itself.",
    newTab: " (opens in a new tab)",
  },
  pt: {
    phases: ["Abrindo páginas públicas…", "Verificando respostas…", "Procurando crashes…", "O agente está usando seu app…"],
    verdict: { fail: "Falha", warn: "Aviso", pass: "Ok", skip: "Pulado" } as Record<Verdict, string>,
    checking: "Testando",
    live: "O que o agente está fazendo agora",
    did: { link: "Abriu", button: "Clicou em", input: "Preencheu" } as Record<ActionStep["kind"], string>,
    outcome: { ok: "funcionou", broke: "quebrou", blocked: "parou aqui: enviaria dados ou sairia do seu app", inert: "não fez nada" },
    agentTitle: "O que o agente fez no seu app",
    agentLead: (n: number, screens: number) => `${plural(n, "ação", "ações")} em ${plural(screens, "tela", "telas")}. O que enviaria ou mudaria dados foi parado antes de sair do navegador.`,
    agentPartial: "O tempo acabou antes de ele usar tudo o que achou.",
    login: CHECK_TEXT.pt.login,
    recheckLogin: "O reteste cobre só a parte pública, porque não salvamos a sua conta de teste. Para testar a área com login de novo, faça um novo teste.",
    takes: "Isso costuma levar de um a dois minutos. Mantenha esta página aberta.",
    copied: "Link do relatório copiado",
    copyLink: "Copiar link privado do relatório",
    another: "Testar outro app",
    recheck: "Testar de novo depois de corrigir",
    rechecking: "Começando…",
    recheckHint: "Corrigiu alguma coisa? Rode o mesmo teste de novo e veja o que mudou desde este.",
    recheckError: "Não conseguimos começar o teste. Tente de novo.",
    compareTitle: "Comparado com o seu teste anterior",
    compareWhen: (when: string) => `Teste anterior: ${when}.`,
    fixedHead: (n: number) => (n === 1 ? "1 problema corrigido" : `${n} problemas corrigidos`),
    fixedNone: "Nada do teste anterior sumiu ainda.",
    winLead: "Você encontrou antes dos seus usuários, e corrigiu.",
    stillThere: (n: number) => `${n} ainda ${n === 1 ? "aparece" : "aparecem"}`,
    newOnes: (n: number) => `${n} ${n === 1 ? "novo" : "novos"} desde o teste anterior`,
    sameAsBefore: "O mesmo resultado do teste anterior.",
    deleteError: "Não conseguimos apagar este relatório. Tente de novo.",
    deleteConfirm: "Apagar este relatório e as capturas de tela de vez?",
    deleteYes: "Sim, apagar",
    cancel: "Cancelar",
    deleteReport: "Apagar este relatório",
    loadError: "Não conseguimos carregar este teste.",
    deleted: "Este relatório foi apagado.",
    deletedText: "Os resultados e as capturas de tela foram removidos dos nossos servidores.",
    newCheck: "Fazer um novo teste",
    loading: "Carregando…",
    finishError: "Não conseguimos terminar o teste.",
    tryAgain: "Tentar de novo",
    testedUrl: "URL testada",
    when: "Testado em",
    found: "Encontramos possíveis problemas",
    foundCount: (n: number, parts: string) => `${plural(n, "possível problema", "possíveis problemas")}${parts ? `: ${parts}` : ""}.`,
    foundLead: "A boa notícia: você encontrou antes dos seus usuários.",
    clean: "Não encontramos problemas nas páginas públicas",
    cleanWithNotes: (n: number) => `${plural(n, "outro ponto merece", "outros pontos merecem")} uma olhada logo abaixo.`,
    honest: "Não encontramos problemas nas páginas públicas testadas nesta execução. Isso não garante que fluxos autenticados, formulários, checkout ou outras jornadas estejam funcionando.",
    tiles: { security: "Segurança", crash: "Crashes", request: "Requisições com falha", page: "Páginas quebradas" },
    scope: (s: string) => `O teste levou ${s} s. O agente nunca envia um formulário de verdade, então para antes de concluir uma compra ou um cadastro. A parte de segurança procura erros comuns; não é uma auditoria completa.`,
    agent: "Copiar o prompt para a sua ferramenta de IA",
    agentCopied: "Relatório copiado",
    agentFailed: "Não deu para copiar automaticamente. Selecione o relatório abaixo e copie:",
    agentHint: "Cole no Claude Code, Lovable, Base44, Bolt, Replit, Cursor ou v0: ele recebe cada problema, a evidência e por onde começar, sem prints nem dados privados.",
    unlockAgent: "Desbloquear o relatório completo e o prompt",
    unlockAgentHint: (n: number) => `Abaixo: o problema mais grave inteiro, de graça. Os outros ${n} e o prompt para colar no Claude Code, Lovable, Base44, Bolt ou Replit estão no relatório completo (${REPORT_UNLOCK_PRICES.pt.label}, pagamento único).`,
    exampleLead: "O problema mais grave, inteiro e de graça. Os outros aparecem listados abaixo e abrem no relatório completo.",
    privateLink: "Só quem tem este link vê este relatório. Ele não aparece em lugar nenhum e não é indexado por buscadores.",
    issuesTitle: "O que encontramos",
    allChecks: (n: number) => `Ver todas as ${n} verificações`,
    visitorSees: "O que um visitante vê",
    desktopAlt: (h: string) => `Captura de tela no desktop de ${h}`,
    mobileAlt: (h: string) => `Captura de tela no celular de ${h}`,
    replayTitle: "Replay da visita",
    replayLead: "Cada página que abrimos, na ordem. A faixa vermelha marca a página onde algo quebrou.",
    replayAlt: (h: string) => `Replay animado das páginas que abrimos em ${h}`,
    replayDownload: "Baixar o GIF",
    desktop: "Desktop, 1280 × 800",
    phone: "Celular, 390 px de largura",
    pagesOpened: "Páginas que abrimos no navegador",
    pagesRegion: "Páginas abertas",
    cols: ["Página", "Status", "Carregamento", "Erros de JS"],
    didntLoad: "Não carregou",
    reloads: "Recarrega sem parar",
    notFound: "Mostra “não encontrado”",
    ctaEyebrow: "Pearcrow Monitor · US$ 19/mês",
    ctaTitle: "Não deixe o próximo bug ser descoberto pelo seu usuário.",
    ctaText: [
      "O /check faz uma verificação pontual das páginas públicas do seu app.",
      "O Pearcrow Monitor roda este mesmo teste todo dia, sozinho, e te avisa por e-mail só quando algo novo quebra.",
    ],
    founding: "Conhecer o Monitor",
    foundingNote: `Cobrado a partir do dia em que você assina. Cancele sozinho quando quiser; a primeira mensalidade é reembolsável a pedido em até ${FOUNDING_TERMS.refundDays} dias.`,
    terms: "Termos (em inglês)",
    stillworks: "Ver o stillworks no GitHub",
    stillworksText: "Usa Claude Code ou Cursor? O stillworks, grátis e open source, testa cada mudança na sua máquina antes do deploy (npx stillworks dev), e o próprio agente pode escrever as jornadas.",
    newTab: " (abre em nova aba)",
  },
};

type Copy = (typeof COPY)["en"];

const VERDICT: Record<Verdict, { icon: PixelIconName; text: string; box: string }> = {
  fail: { icon: "fail", text: "text-critical", box: "border-critical bg-critical-soft" },
  warn: { icon: "inconclusive", text: "text-warning", box: "border-warning bg-warning-soft" },
  pass: { icon: "pass", text: "text-success", box: "border-line bg-card" },
  skip: { icon: "inconclusive", text: "text-muted", box: "border-line bg-card" },
};

const ORDER: Record<Verdict, number> = { fail: 0, warn: 1, pass: 2, skip: 3 };

function host(url: string): string {
  try {
    const u = new URL(url);
    return redact(`${u.host}${u.pathname === "/" ? "" : u.pathname}`);
  } catch {
    return redact(url);
  }
}

function CheckRow({ check, t }: { check: CheckItem; t: Copy }) {
  const v = VERDICT[check.verdict];
  return (
    <li className={cn("rounded-md border p-4", v.box)}>
      <div className="flex items-start gap-3">
        <PixelIcon name={v.icon} size={16} className={cn("mt-1 shrink-0", v.text)} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold">{check.label}</span>
            <span className={cn("font-pixel text-sm", v.text)}>{t.verdict[check.verdict]}</span>
          </p>
          <p className="mt-1 text-[15px] text-muted">{redact(check.detail)}</p>
          {check.items?.length ? (
            <ul className="mt-2 space-y-1 font-mono text-[13px] text-ink">
              {check.items.map((item) => (
                <li key={item} className="break-all">
                  {redact(item)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/** Os passos do agente, um por linha: o que usou, onde e o que aconteceu. */
function AgentSteps({ steps, t }: { steps: ActionStep[]; t: Copy }) {
  return (
    <ol className="space-y-1.5 text-[15px]">
      {steps.map((step, i) => {
        const outcome = step.problem ? "broke" : step.blocked ? "blocked" : step.inert ? "inert" : "ok";
        return (
          <li key={i} className="flex items-start gap-2">
            <PixelIcon name={outcome === "broke" ? "fail" : outcome === "ok" ? "pass" : "inconclusive"} size={12} className={cn("mt-1.5 shrink-0", outcome === "broke" ? "text-critical" : outcome === "ok" ? "text-success" : "text-warning")} />
            <span className="min-w-0 break-words">
              {t.did[step.kind]} <span className="font-semibold">“{redact(step.label)}”</span> <span className="font-mono text-[13px] text-muted">{redact(step.route)}</span>{" "}
              <span className={outcome === "broke" ? "font-semibold text-critical" : "text-muted"}>{t.outcome[outcome]}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Progress({ url, startedAt, steps, t }: { url: string; startedAt: number; steps: ActionStep[]; t: Copy }) {
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const elapsed = Math.max(0, Math.round((now - startedAt) / 1000));
  // 4 etapas em ~40 s: a última fica até o relatório chegar
  const phase = steps.length ? t.phases[t.phases.length - 1] : t.phases[Math.min(t.phases.length - 2, Math.floor(elapsed / 10))];
  return (
    <div className="rounded-md border border-line-strong bg-card p-6 shadow-[5px_5px_0_0_var(--line)] sm:p-8">
      <p role="status" aria-live="polite" className="flex items-center gap-3 font-pixel text-lg text-accent">
        <PixelLoader />
        {phase}
      </p>
      <p className="mt-3 text-muted">
        {t.checking} <span className="break-all font-mono text-ink">{host(url)}</span>. {t.takes}
      </p>
      <p className="mt-1 text-sm text-muted">{elapsed} s</p>
      {steps.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <h2 className="mb-3 text-lg font-bold">{t.live}</h2>
          <AgentSteps steps={steps.slice(-8)} t={t} />
        </div>
      )}
    </div>
  );
}

function readToken(id: string): string | null {
  try {
    return window.localStorage.getItem(deleteTokenKey(id));
  } catch {
    return null;
  }
}

/** Quem criou o teste (o token está neste navegador) pode apagar o relatório de vez. */
function DeleteReport({ id, onDeleted, t }: { id: string; onDeleted: () => void; t: Copy }) {
  const [token, setToken] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // o localStorage só existe no navegador: lido depois de montar, para o HTML do servidor bater com o do cliente
    const timer = setTimeout(() => setToken(readToken(id)), 0);
    return () => clearTimeout(timer);
  }, [id]);

  if (!token) return null;

  async function remove() {
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/check/${id}`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) }).catch(() => null);
    if (response?.ok) {
      try {
        window.localStorage.removeItem(deleteTokenKey(id));
      } catch {
        // nada a limpar
      }
      onDeleted();
      return;
    }
    const body = (await response?.json().catch(() => ({}))) as { error?: { message?: string } } | undefined;
    setError(t === COPY.pt ? t.deleteError : (body?.error?.message ?? t.deleteError));
    setBusy(false);
  }

  return (
    <div className="mt-3">
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">{t.deleteConfirm}</span>
          <button type="button" onClick={() => void remove()} disabled={busy} className={buttonClasses("secondary", "md", "border-critical text-critical")}>
            {busy ? <PixelLoader /> : <Trash2 aria-hidden="true" className="h-4 w-4" />}
            {t.deleteYes}
          </button>
          <button type="button" onClick={() => setConfirming(false)} disabled={busy} className={buttonClasses("ghost", "md")}>
            {t.cancel}
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={buttonClasses("ghost", "md", "px-0 text-muted hover:text-critical")}>
          <Trash2 aria-hidden="true" className="h-4 w-4" />
          {t.deleteReport}
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-critical">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * "Testar de novo depois de corrigir": só para quem criou o teste (o token está neste navegador). Abre o
 * teste novo com ?prev= este, e o relatório novo compara os dois.
 */
function RecheckButton({ id, t, locale }: { id: string; t: Copy; locale: Locale }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setToken(readToken(id)), 0);
    return () => clearTimeout(timer);
  }, [id]);

  if (!token) return null;

  async function recheck() {
    if (busy) return;
    setBusy(true);
    setError(null);
    sendFunnelEvent("cta_click", "check_recheck");
    try {
      const response = await fetch(`/api/check/${id}/recheck`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, locale, allowed: true }) });
      const data = (await response.json().catch(() => ({}))) as { id?: string; deleteToken?: string; error?: { message?: string; code?: string } };
      if (!response.ok || !data.id) throw new Error(apiError(locale, data.error, t.recheckError));
      try {
        if (data.deleteToken) window.localStorage.setItem(deleteTokenKey(data.id), data.deleteToken);
      } catch {
        // sem armazenamento: o relatório novo funciona igual, só sem apagar e sem testar de novo
      }
      track("app_check_started", { source: "recheck" });
      router.push(localePath(locale, `/check/${data.id}?prev=${id}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : t.recheckError);
      setBusy(false);
    }
  }

  return (
    <div className="mb-4">
      <button type="button" onClick={() => void recheck()} disabled={busy} className={buttonClasses("secondary", "md", "w-full whitespace-normal text-center sm:w-auto")}>
        {busy ? <PixelLoader /> : <RefreshCw aria-hidden="true" className="h-4 w-4 shrink-0" />}
        {busy ? t.rechecking : t.recheck}
      </button>
      <p className="mt-1.5 text-sm text-muted">{t.recheckHint}</p>
      {error && (
        <p role="alert" className="mt-1 text-sm font-semibold text-critical">
          {error}
        </p>
      )}
    </div>
  );
}

/** O que mudou desde o teste anterior do mesmo app: corrigidos, os que continuam e os novos. */
function Comparison({ previous, previousAt, current, t, locale }: { previous: CheckIssue[]; previousAt: string; current: CheckIssue[]; t: Copy; locale: Locale }) {
  const result = compareIssues(previous, current);
  const fixed = result.fixed.length;
  return (
    <section aria-labelledby="compare-heading" className={cn("rounded-md border p-5 sm:p-6", fixed ? "border-2 border-success bg-card" : "border-line bg-card")}>
      <h2 id="compare-heading" className="text-xl font-bold sm:text-2xl">
        {t.compareTitle}
      </h2>
      <p className="mt-1 text-sm text-muted">{t.compareWhen(formatWhen(previousAt, locale))}</p>
      {fixed ? (
        <>
          <p className="mt-4 flex items-center gap-2 text-2xl font-bold text-success">
            <PixelIcon name="pass" size={18} />
            {t.fixedHead(fixed)}
          </p>
          <p className="mt-1">{t.winLead}</p>
          <ul className="mt-3 space-y-1 text-[15px]">
            {result.fixed.map((issue) => (
              <li key={issue.key} className="flex items-start gap-2">
                <PixelIcon name="pass" size={12} className="mt-1.5 shrink-0 text-success" />
                <span className="min-w-0 break-words">
                  <span className="line-through decoration-success/60">{issue.title}</span>
                  {issue.route ? <span className="ml-1 font-mono text-[13px] text-muted">{issue.route}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-4 font-semibold">{result.remaining.length || result.added.length ? t.fixedNone : t.sameAsBefore}</p>
      )}
      {(result.remaining.length > 0 || result.added.length > 0) && (
        <p className="mt-3 text-sm text-muted">{[result.remaining.length ? t.stillThere(result.remaining.length) : null, result.added.length ? t.newOnes(result.added.length) : null].filter(Boolean).join(" · ")}</p>
      )}
    </section>
  );
}

/** O link privado deste relatório (para a própria pessoa guardar) e "testar outro app". */
function ReportLinks({ id, t, locale }: { id: string; t: Copy; locale: Locale }) {
  return (
    <>
    <RecheckButton id={id} t={t} locale={locale} />
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <CopyButton
        text={() => window.location.href}
        label={t.copyLink}
        copiedLabel={t.copied}
        failedLabel={t.agentFailed}
        variant="secondary"
        icon={<Copy aria-hidden="true" className="h-4 w-4" />}
        onCopy={(ok) => ok && sendFunnelEvent("share_click", "check_copy")}
      />
      <Link href={localePath(locale, "/check")} className={buttonClasses("ghost", "md")}>
        <RotateCcw aria-hidden="true" className="h-4 w-4" />
        {t.another}
      </Link>
    </div>
    </>
  );
}

/**
 * O fim do relatório: o que o /check é (pontual, páginas públicas), o que a Pearcrow está construindo
 * (em desenvolvimento) e os dois caminhos: o plano pago (Founding Customer) e o stillworks. Sem lista de espera.
 */
function NextSteps({ t, locale }: { t: Copy; locale: Locale }) {
  return (
    <section aria-labelledby="next-heading" className="rounded-md border border-line-strong bg-surface p-5 sm:p-8">
      <p className="eyebrow">{t.ctaEyebrow}</p>
      <h2 id="next-heading" className="mt-3 text-2xl font-bold sm:text-3xl">
        {t.ctaTitle}
      </h2>
      <div className="mt-3 max-w-2xl space-y-2 text-muted">
        {t.ctaText.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>

      <div className="mt-6 max-w-xl border-l-4 border-action bg-accent-soft px-4 py-3">
        <Link
          href={localePath(locale, FOUNDING_PATH)}
          onClick={() => sendFunnelEvent("cta_click", "check_report_founding")}
          className={buttonClasses("primary", "md", "w-full whitespace-normal text-center sm:w-auto")}
        >
          {t.founding}
          <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
        </Link>
        <p className="mt-2 text-sm">
          {t.foundingNote} <Link href={`/terms#${FOUNDING_TERMS_ANCHOR}`}>{t.terms}</Link>
        </p>
      </div>

      <p className="mt-6 max-w-xl text-[15px] text-muted">
        {t.stillworksText}{" "}
        <a href={STILLWORKS_LINK} target="_blank" rel="noopener noreferrer" onClick={() => sendFunnelEvent("cta_click", "check_stillworks")} className="inline-flex items-center gap-1 font-semibold">
          {t.stillworks}
          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          <span className="sr-only">{t.newTab}</span>
        </a>
      </p>
    </section>
  );
}

const SIGNUP_BRIDGE = {
  en: {
    title: "Not checked: your sign-up",
    text: "This check only reads public pages. Sign-up is where AI-built apps break most, and it sits behind a form. Test it now: we create a test account and tell you if it worked.",
    cta: "Test my sign-up",
  },
  pt: {
    title: "Não testado: seu cadastro",
    text: "Este teste só lê páginas públicas. O cadastro é onde apps feitos com IA mais quebram, e ele fica atrás de um formulário. Teste agora: criamos uma conta de teste e dizemos se funcionou.",
    cta: "Testar meu cadastro",
  },
} satisfies Record<Locale, unknown>;

/** A ponte do relatório para o teste de cadastro: o que o /check não cobriu, e o botão para cobrir. */
function SignupBridge({ appUrl, locale }: { appUrl: string; locale: Locale }) {
  const t = SIGNUP_BRIDGE[locale];
  return (
    <section aria-labelledby="signup-bridge-heading" className="rounded-md border-2 border-action bg-accent-soft p-5 sm:p-6">
      <h2 id="signup-bridge-heading" className="text-xl font-bold">
        {t.title}
      </h2>
      <p className="mt-2 max-w-2xl">{t.text}</p>
      <Link
        href={`/check/signup?url=${encodeURIComponent(appUrl)}`}
        onClick={() => sendFunnelEvent("cta_click", "check_report_signup_test")}
        className={buttonClasses("primary", "md", "mt-4")}
      >
        {t.cta}
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </section>
  );
}

export function CheckReportView({ id, locale = "en", prevId, unlockSession }: { id: string; locale?: Locale; prevId?: string; unlockSession?: string }) {
  const t = COPY[locale];
  const [report, setReport] = useState<CheckReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startedAt] = useState(() => Date.now());
  const [deleted, setDeleted] = useState(false);
  const viewed = useRef(false);
  const unlockTracked = useRef(false);
  const [slowPayment, setSlowPayment] = useState(false);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let paymentTries = 0;
    async function load() {
      try {
        // ?unlock=: a volta do Stripe Checkout do relatório completo; o servidor confere o pagamento e libera
        const query = new URLSearchParams({ l: locale, ...(unlockSession ? { [UNLOCK_PARAM]: unlockSession } : {}) });
        const response = await fetch(`/api/check/${id}?${query}`, { cache: "no-store" });
        const body = (await response.json().catch(() => ({}))) as unknown;
        if (!response.ok) {
          const message = (body as { error?: { message?: string } }).error?.message;
          throw new Error(locale === "pt" ? COPY.pt.loadError : message || COPY.en.loadError);
        }
        if (stop) return;
        const data = body as CheckReport;
        setReport(data);
        setError(null);
        if (unlockSession && data.unlocked && !unlockTracked.current) {
          unlockTracked.current = true;
          track("report_unlock_completed", {});
          // tira o id da sessão da barra de endereço: o link do relatório volta a ser o de sempre
          const clean = new URL(window.location.href);
          clean.searchParams.delete(UNLOCK_PARAM);
          window.history.replaceState(null, "", clean);
        }
        if (data.status === "queued" || data.status === "running") timer = setTimeout(load, POLL_MS);
        else if (data.payment === "checking" || data.payment === "processing") {
          // o pagamento ainda não foi confirmado: confere de novo até o relatório abrir
          paymentTries += 1;
          const slow = paymentTries >= PAYMENT_FAST_TRIES;
          setSlowPayment(slow);
          timer = setTimeout(load, slow || data.payment === "processing" ? PAYMENT_SLOW_MS : POLL_MS);
        }
      } catch (err) {
        if (stop) return;
        setError(err instanceof Error ? err.message : COPY[locale].loadError);
        // um soluço de rede não encerra a espera: tenta de novo mais devagar
        timer = setTimeout(load, POLL_MS * 2);
      }
    }
    void load();
    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
    };
  }, [id, locale, unlockSession]);

  // relatório trancado: a API mandou o resultado sem detalhes e o resumo pronto (um problema inteiro e o tipo dos outros)
  const preview = report?.locked ? (report.preview ?? null) : null;
  const issues = useMemo(() => {
    if (report?.status !== "done" || !report.result) return [];
    if (report.locked) return report.preview?.example ? [report.preview.example] : [];
    return buildIssues(report.result, locale);
  }, [report, locale]);

  // o teste anterior do mesmo app (?prev=), para comparar; se não existir mais, o relatório segue sem a comparação
  const [previous, setPrevious] = useState<CheckReport | null>(null);
  const done = report?.status === "done";
  useEffect(() => {
    if (!prevId || !done) return;
    let stop = false;
    fetch(`/api/check/${prevId}?l=${locale}`, { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<CheckReport>) : null))
      .then((data) => {
        if (!stop && data?.status === "done" && data.result && !data.locked && data.url === report?.url) setPrevious(data);
      })
      .catch(() => undefined);
    return () => {
      stop = true;
    };
  }, [prevId, done, report?.url, locale]);
  const previousIssues = useMemo(() => (previous?.result ? (report?.result ? retested(buildIssues(previous.result, locale), previous.result, report.result) : buildIssues(previous.result, locale)) : null), [previous, report, locale]);
  const comparison = previousIssues && !preview ? compareIssues(previousIssues, issues) : null;
  const win = comparison ? { fixed: fixedProblemCount(comparison) || comparison.fixed.length, remaining: problemCount(countIssues(issues)) } : null;

  useEffect(() => {
    if (report?.status === "done" && report.result && !viewed.current) {
      viewed.current = true;
      const counts = report.preview?.counts ?? countIssues(issues);
      track("app_check_viewed", { fail: report.result.summary.fail, warn: report.result.summary.warn, locked: Boolean(report.locked), ...counts });
    }
  }, [report, issues]);

  if (deleted) {
    return (
      <div role="status" className="rounded-md border border-line-strong bg-card p-6">
        <p className="text-lg font-semibold">{t.deleted}</p>
        <p className="mt-1 text-muted">{t.deletedText}</p>
        <Link href={localePath(locale, "/check")} className={buttonClasses("primary", "md", "mt-4")}>
          {t.newCheck}
        </Link>
      </div>
    );
  }

  if (!report) {
    return error ? (
      <p role="alert" className="rounded-md border border-critical bg-critical-soft p-4 font-semibold text-critical">
        {error}
      </p>
    ) : (
      <p role="status" className="flex items-center gap-3 font-pixel text-lg text-accent">
        <PixelLoader />
        {t.loading}
      </p>
    );
  }

  if (report.status === "queued" || report.status === "running") return <Progress url={report.url} startedAt={startedAt} steps={report.progress ?? []} t={t} />;

  if (report.status === "failed" || !report.result) {
    return (
      <div className="rounded-md border border-critical bg-critical-soft p-6">
        <p role="alert" className="font-semibold text-critical">
          {report.error ?? t.finishError}
        </p>
        <Link href={localePath(locale, "/check")} className={buttonClasses("primary", "md", "mt-4")}>
          {t.tryAgain}
        </Link>
      </div>
    );
  }

  const { result, screenshots, payment } = report;
  // quem já pagou não vê o convite para pagar enquanto a confirmação não chega
  const waiting = payment === "checking" || payment === "processing";
  const counts = preview?.counts ?? countIssues(issues);
  const problems = problemCount(counts);
  const summary = publicSummary(counts);
  // o que a correção no GitHub trata
  const fixable = issues.filter(isFixable).length;
  const checks = [...result.checks].sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict]);
  // sem possíveis problemas o título é verde, mesmo com avisos gerais (lentidão, prévia de link): eles aparecem em laranja na lista
  const tone = problems ? "text-critical" : "text-success";

  return (
    <div className="space-y-12">
      {payment && <PaymentNotice state={payment} slow={slowPayment} locale={locale} />}
      <section aria-labelledby="summary-heading" className="rounded-md border border-line-strong bg-card p-5 shadow-[5px_5px_0_0_var(--line)] sm:p-8">
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-muted">{t.testedUrl}</dt>
          <dd className="min-w-0 break-all font-mono text-ink">{displayUrl(result.finalUrl)}</dd>
          <dt className="text-muted">{t.when}</dt>
          <dd>{formatWhen(report.createdAt, locale)}</dd>
        </dl>

        <h2 id="summary-heading" className={cn("mt-4 text-2xl font-bold sm:text-3xl", tone)}>
          {problems ? t.found : t.clean}
        </h2>
        {problems ? (
          <>
            <p className="mt-2 text-lg font-semibold">{t.foundCount(problems, countParts(counts, locale))}</p>
            <p className="mt-1 text-muted">{t.foundLead}</p>
          </>
        ) : (
          <p className="mt-2 text-lg">
            {t.honest} {counts.other ? t.cleanWithNotes(counts.other) : ""}
          </p>
        )}

        <dl className="mt-5 grid grid-cols-2 gap-2 sm:max-w-2xl sm:grid-cols-4 sm:gap-3">
          {(
            [
              // relatórios antigos não têm a contagem de segurança
              [t.tiles.security, counts.security ?? 0],
              [t.tiles.crash, counts.crash],
              [t.tiles.request, counts.request],
              [t.tiles.page, counts.page],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-lg border border-line p-2 sm:p-3">
              <dt className="text-xs text-muted sm:text-sm">{label}</dt>
              <dd className={cn("font-pixel text-2xl", value ? "text-critical" : "text-success")}>{value}</dd>
            </div>
          ))}
        </dl>
        {result.actions?.login && <p className="mt-4 font-semibold">{t.login[result.actions.login]}</p>}
        <p className="mt-4 text-sm text-muted">{t.scope((result.meta.durationMs / 1000).toFixed(0))}</p>

        {preview && waiting ? null : preview ? (
          <div className="mt-5">
            <a href="#unlock" data-cta="check_unlock_summary" className={buttonClasses("primary", "lg", "w-full !whitespace-normal py-2 text-center sm:w-auto")}>
              <Lock aria-hidden="true" className="h-5 w-5" />
              {t.unlockAgent}
            </a>
            <p className="mt-2 text-sm text-muted">{t.unlockAgentHint(preview.hidden.filter(isProblem).length)}</p>
          </div>
        ) : (
        <div className="mt-5">
          <CopyButton
            text={() => agentPrompt({ url: result.finalUrl, createdAt: report.createdAt, issues, locale })}
            label={t.agent}
            copiedLabel={t.agentCopied}
            failedLabel={t.agentFailed}
            variant="primary"
            size="lg"
            icon={<Bot aria-hidden="true" className="h-5 w-5" />}
            onCopy={(ok) => {
              sendFunnelEvent("cta_click", "check_copy_agent");
              track("app_check_agent_copied", { ok, problems, other: counts.other });
            }}
          />
          <p className="mt-2 text-sm text-muted">{t.agentHint}</p>
        </div>
        )}

        <div className="mt-5 border-t border-line pt-4">
          <ReportLinks id={report.id} t={t} locale={locale} />
          {result.actions?.login === "ok" && <p className="mt-3 text-sm text-muted">{t.recheckLogin}</p>}
          <p className="mt-3 flex items-start gap-2 text-sm text-muted">
            <Lock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t.privateLink}</span>
          </p>
          <DeleteReport id={report.id} onDeleted={() => setDeleted(true)} t={t} />
        </div>
      </section>

      {previous && previousIssues && <Comparison previous={previousIssues} previousAt={previous.createdAt} current={issues} t={t} locale={locale} />}
      {/* com vitória, o compartilhamento sobe para logo depois da comparação: é o momento de postar */}
      {win && win.fixed > 0 && !counts.security && <ShareReport summary={summary} appUrl={result.finalUrl} locale={locale} win={win} />}

      <section aria-labelledby="issues-heading">
        <h2 id="issues-heading" className="text-2xl font-bold">
          {t.issuesTitle}
        </h2>
        {preview && <p className="mt-2 text-muted">{t.exampleLead}</p>}
        {issues.length ? (
          <div className="mt-5">
            <CheckIssues issues={issues} locale={locale} />
          </div>
        ) : (
          <p className="mt-4 flex items-start gap-3 rounded-md border border-line bg-card p-4">
            <PixelIcon name="pass" size={16} className="mt-1 shrink-0 text-success" />
            <span>{t.honest}</span>
          </p>
        )}
        {preview && !waiting && (
          <div id="unlock" className="mt-8 scroll-mt-24">
            <UnlockOffer checkId={report.id} hidden={preview.hidden} locale={locale} />
          </div>
        )}
        <details className="group mt-6">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold text-accent [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">
              ›
            </span>
            {t.allChecks(checks.length)}
          </summary>
          <ul className="mt-3 space-y-3">
            {checks.map((check) => (
              <CheckRow key={check.id} check={check} t={t} />
            ))}
          </ul>
        </details>
      </section>

      {result.actions && result.actions.steps.length > 0 && (
        <section aria-labelledby="agent-heading">
          <h2 id="agent-heading" className="text-2xl font-bold">
            {t.agentTitle}
          </h2>
          <p className="mb-5 mt-2 text-muted">
            {t.agentLead(result.actions.steps.length, result.actions.screens)} {result.actions.complete ? "" : t.agentPartial}
          </p>
          <AgentSteps steps={result.actions.steps} t={t} />
        </section>
      )}

      {/* o monitor diário (o que se vende), logo depois dos problemas: só para quem criou o teste (este relatório é a primeira base) */}
      {FOUNDING_PLAN_ON_SALE && <MonitorOffer checkId={report.id} appUrl={result.finalUrl} locale={locale} problems={problems} locked={Boolean(preview)} />}

      {/* a correção no GitHub libera só depois de 30 dias de plano: não disputa com o desbloqueio enquanto o relatório está trancado */}
      {FOUNDING_PLAN_ON_SALE && !preview && <FixOffer checkId={report.id} locale={locale} problems={fixable} />}

      {/* o que o teste grátis não abre: o cadastro, que o teste de cadastro (beta) cobre */}
      {MONITOR_ON_SALE && <SignupBridge appUrl={result.finalUrl} locale={locale} />}

      {/* com uma falha de segurança aberta, nada de convite para postar: o post diria onde atacar */}
      {!(win && win.fixed > 0) && !counts.security && <ShareReport summary={summary} appUrl={result.finalUrl} locale={locale} />}

      {screenshots?.replay && (
        <section aria-labelledby="replay-heading">
          <h2 id="replay-heading" className="text-2xl font-bold">
            {t.replayTitle}
          </h2>
          <p className="mt-2 text-muted">{t.replayLead}</p>
          <figure className="mt-5 max-w-[640px]">
            {/* eslint-disable-next-line @next/next/no-img-element -- GIF animado em data URL, gerado no servidor */}
            <img src={screenshots.replay} alt={t.replayAlt(host(result.finalUrl))} width={640} height={430} className="h-auto w-full rounded-md border border-line" />
            <figcaption className="mt-2 text-sm">
              <a href={screenshots.replay} download={`publishub-replay-${host(result.finalUrl)}.gif`} className="font-semibold text-accent underline underline-offset-4">
                {t.replayDownload}
              </a>
            </figcaption>
          </figure>
        </section>
      )}

      {(screenshots?.desktop || screenshots?.mobile) && (
        <section aria-labelledby="shots-heading">
          <h2 id="shots-heading" className="text-2xl font-bold">
            {t.visitorSees}
          </h2>
          <div className="mt-5 grid items-start gap-6 md:grid-cols-[1fr_auto]">
            {screenshots.desktop && (
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element -- data URL gerada no servidor */}
                <img src={screenshots.desktop} alt={t.desktopAlt(host(result.finalUrl))} width={1280} height={800} className="h-auto w-full rounded-md border border-line" />
                <figcaption className="mt-2 text-sm text-muted">{t.desktop}</figcaption>
              </figure>
            )}
            {screenshots.mobile && (
              <figure className="mx-auto w-[200px] md:w-[220px]">
                {/* eslint-disable-next-line @next/next/no-img-element -- data URL gerada no servidor */}
                <img src={screenshots.mobile} alt={t.mobileAlt(host(result.finalUrl))} width={390} height={844} className="h-auto w-full rounded-md border border-line" />
                <figcaption className="mt-2 text-sm text-muted">{t.phone}</figcaption>
              </figure>
            )}
          </div>
        </section>
      )}

      {result.pages.length > 0 && (
        <section aria-labelledby="pages-heading">
          <h2 id="pages-heading" className="text-2xl font-bold">
            {t.pagesOpened}
          </h2>
          <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label={t.pagesRegion}>
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr>
                  {t.cols.map((h) => (
                    <th key={h} scope="col" className="border-b border-line-strong px-3 py-2 text-left font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.pages.map((page) => (
                  <tr key={page.url}>
                    <td className="border-b border-line px-3 py-2 font-mono break-all">{host(page.url)}</td>
                    <td className="border-b border-line px-3 py-2">{page.reloading ? t.reloads : page.error ? t.didntLoad : page.notFound ? t.notFound : (page.status ?? "–")}</td>
                    <td className="border-b border-line px-3 py-2">{page.loadMs !== null ? `${(page.loadMs / 1000).toFixed(1)} s` : "–"}</td>
                    <td className={cn("border-b border-line px-3 py-2", page.jsErrors ? "font-semibold text-critical" : "")}>{page.jsErrors}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {MONITOR_ON_SALE && <NextSteps t={t} locale={locale} />}
    </div>
  );
}
