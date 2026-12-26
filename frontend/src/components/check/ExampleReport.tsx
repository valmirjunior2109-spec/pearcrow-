"use client";

import { Bot } from "lucide-react";
import { CheckForm } from "@/components/check/CheckForm";
import { CheckIssues } from "@/components/check/CheckIssues";
import { CopyButton } from "@/components/check/CopyButton";
import { WaitlistTracker } from "@/components/waitlist/WaitlistTracker";
import { EXAMPLE_CREATED_AT, EXAMPLE_PASSED, exampleResult } from "@/lib/check/example";
import { agentPrompt, buildIssues, countIssues, countParts, formatWhen, problemCount } from "@/lib/check/issues";
import { REPORT_UNLOCK_PRICES } from "@/lib/check/unlock";
import { sendFunnelEvent } from "@/lib/funnel";
import { HTML_LANG, type Locale } from "@/lib/i18n";

/**
 * O relatório completo de exemplo, com os mesmos componentes do relatório de verdade: quem ainda não tem uma URL à mão,
 * ou quer saber pelo que pagaria, vê o que recebe antes de testar.
 */

const COPY = {
  en: {
    eyebrow: "Example report",
    title: "What a full report looks like",
    lead: "A real check of our own demo app, which has bugs on purpose. This is the full version, with every problem open.",
    app: "App",
    when: "Checked on",
    found: (n: number, parts: string) => `${n} possible problems: ${parts}.`,
    passed: `${EXAMPLE_PASSED} other checks passed. No exposed secret keys or private files found.`,
    copy: "Copy this prompt for your AI tool",
    copied: "Prompt copied",
    failed: "Couldn't copy automatically. Select the text below and copy it:",
    copyHint: "This is what you'd paste into Claude Code, Cursor or Lovable.",
    issues: "What the check found",
    price: `On your app, the summary and the most serious problem are always free. With one problem, so is the full report. With two or more, opening the rest costs ${REPORT_UNLOCK_PRICES.en.label}, one-time.`,
    ctaTitle: "Now check yours",
    cta: "Check my app free",
  },
  pt: {
    eyebrow: "Relatório de exemplo",
    title: "Como é um relatório completo",
    lead: "Um teste de verdade do nosso próprio app de demonstração, que tem bugs de propósito. Esta é a versão completa, com todos os problemas abertos.",
    app: "App",
    when: "Testado em",
    found: (n: number, parts: string) => `${n} possíveis problemas: ${parts}.`,
    passed: `Outras ${EXAMPLE_PASSED} verificações passaram. Nenhuma chave secreta exposta nem arquivo privado aberto.`,
    copy: "Copiar este prompt para a sua IA",
    copied: "Prompt copiado",
    failed: "Não deu para copiar automaticamente. Selecione o texto abaixo e copie:",
    copyHint: "É isto que você colaria no Claude Code, no Cursor ou no Lovable.",
    issues: "O que o teste encontrou",
    price: `No seu app, o resumo e o problema mais grave são sempre grátis. Com um problema só, o relatório completo também. Com dois ou mais, abrir o resto custa ${REPORT_UNLOCK_PRICES.pt.label}, pagamento único.`,
    ctaTitle: "Agora teste o seu",
    cta: "Testar meu app grátis",
  },
} satisfies Record<Locale, unknown>;

export function ExampleReport({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const result = exampleResult(locale);
  const issues = buildIssues(result, locale);
  const counts = countIssues(issues);
  return (
    <div lang={HTML_LANG[locale]} className="container-page max-w-4xl space-y-12 py-12 sm:py-16">
      <WaitlistTracker />
      <header>
        <p className="eyebrow">{t.eyebrow}</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{t.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{t.lead}</p>
      </header>

      <section aria-labelledby="example-summary" className="rounded-md border border-line-strong bg-card p-5 sm:p-8">
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-muted">{t.app}</dt>
          <dd className="min-w-0 break-all font-mono">pearcrow.com/demo/bugs</dd>
          <dt className="text-muted">{t.when}</dt>
          {/* o fuso do servidor e o do navegador podem diferir */}
          <dd suppressHydrationWarning>{formatWhen(EXAMPLE_CREATED_AT, locale)}</dd>
        </dl>
        <h2 id="example-summary" className="mt-4 text-2xl font-bold text-critical">
          {t.found(problemCount(counts), countParts(counts, locale))}
        </h2>
        <p className="mt-2 text-muted">{t.passed}</p>
        <CopyButton
          className="mt-5"
          text={() => agentPrompt({ url: result.finalUrl, createdAt: EXAMPLE_CREATED_AT, issues, locale })}
          label={t.copy}
          copiedLabel={t.copied}
          failedLabel={t.failed}
          variant="secondary"
          icon={<Bot aria-hidden="true" className="h-5 w-5" />}
          onCopy={() => sendFunnelEvent("cta_click", "example_copy_agent")}
        />
        <p className="mt-2 text-sm text-muted">{t.copyHint}</p>
      </section>

      <section aria-labelledby="example-issues">
        <h2 id="example-issues" className="text-2xl font-bold">
          {t.issues}
        </h2>
        <div className="mt-5">
          <CheckIssues issues={issues} locale={locale} />
        </div>
        <p className="mt-6 max-w-2xl text-muted">{t.price}</p>
      </section>

      <section aria-labelledby="example-cta">
        <h2 id="example-cta" className="text-2xl font-bold sm:text-3xl">
          {t.ctaTitle}
        </h2>
        <CheckForm source="check_example" locale={locale} submitLabel={t.cta} showExample={false} className="mt-5 max-w-xl" />
      </section>
    </div>
  );
}
