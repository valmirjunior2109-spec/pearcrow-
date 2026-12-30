"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Check, FileWarning, GitMerge, GitPullRequest, Globe, Mail, ScanSearch } from "lucide-react";
import { cn } from "@/lib/cn";
import { FOUNDING_PLAN_ON_SALE } from "@/lib/founding";
import type { Locale } from "@/lib/i18n";

/**
 * A demonstração do produto na home: 1. o teste grátis e 2. o relatório, com os dados de um teste real (o app de
 * demonstração pearcrow.com/demo/bugs, que tem bugs de propósito); 3. o e-mail do monitor diário, um exemplo;
 * 4. a correção no GitHub (só com o plano mensal à venda). Troca sozinha a cada poucos segundos enquanto está na tela; as abas trocam na hora.
 */

const DEMO_URL = "pearcrow.com/demo/bugs";

const COPY = {
  en: {
    eyebrow: "Product demo",
    title: "What Pearcrow does, start to finish.",
    sub: "The check and the report are a real run on our demo app, which has bugs on purpose. The email is an example.",
    tabs: ["1. Free check", "2. The report", "3. The daily email", "4. Fix on GitHub"],
    tags: ["Free", "Free, in full", "Free for one app", "US$ 19/month · after 30 days"],
    check: {
      steps: ["Opening the app in Chromium", "Desktop and phone-sized screens", "Visiting key pages, following internal links", "Recording crashes and failed requests"],
      found: "2 problems found in 41 s",
    },
    report: {
      title: "2 problems and 1 note on pearcrow.com/demo/bugs",
      items: [
        { tag: "Crash", text: "TypeError: Cannot read properties of undefined (reading 'plan')", where: "/dashboard" },
        { tag: "Broken page", text: "Link to a page that answers 404", where: "/pricing" },
        { tag: "Note", text: "GET /api/demo/notes → 401 (needs a login)", where: "/" },
      ],
      note: "Each problem comes with the evidence, steps to reproduce and a prompt for your coding agent.",
    },
    alert: {
      subject: "1 new problem on acme-notes.lovable.app",
      intro: "Today's check found 1 problem that wasn't there in the previous check:",
      problem: "POST /api/checkout → 500 (/pricing)",
      promptLead: "Paste this into Claude Code, Cursor or Lovable to fix it:",
      prompt: ["### 1. A request failed", "Page: /pricing", "Evidence: POST /api/checkout → 500", "Find the root cause before changing the code."],
      note: "Nothing new broke? No email. What was already broken isn't repeated.",
    },
    fix: {
      connect: "GitHub connected · acme/notes-app",
      steps: ["Reads the code paths named by the evidence", "Fixes each root cause, keeps your style", "Runs your typecheck, lint and build", "Pushes branch pearcrow/fix-3f2a9c1e"],
      pr: "Fix 3 production problems found by Pearcrow",
      files: "src/app/dashboard/page.tsx · src/lib/api.ts · src/components/Nav.tsx",
      checks: "All checks passed",
      merged: "Merged into main by Pearcrow",
      note: "Nothing changes in your code before you pay. Every change is a pull request, merged only when your checks pass.",
    },
  },
  pt: {
    eyebrow: "Demonstração do produto",
    title: "O que a Pearcrow faz, do começo ao fim.",
    sub: "O teste e o relatório são uma execução real no nosso app de demonstração, que tem bugs de propósito. O e-mail é um exemplo.",
    tabs: ["1. Teste grátis", "2. O relatório", "3. O e-mail diário", "4. Correção no GitHub"],
    tags: ["Grátis", "Grátis e completo", "Grátis para um app", "US$ 19/mês · após 30 dias"],
    check: {
      steps: ["Abrindo o app no Chromium", "Tela de computador e de celular", "Visitando as páginas principais e os links internos", "Registrando erros e requisições com falha"],
      found: "2 problemas encontrados em 41 s",
    },
    report: {
      title: "2 problemas e 1 aviso em pearcrow.com/demo/bugs",
      items: [
        { tag: "Erro", text: "TypeError: Cannot read properties of undefined (reading 'plan')", where: "/dashboard" },
        { tag: "Página quebrada", text: "Link para uma página que responde 404", where: "/pricing" },
        { tag: "Aviso", text: "GET /api/demo/notes → 401 (pede login)", where: "/" },
      ],
      note: "Cada problema vem com a evidência, os passos para reproduzir e um prompt para o seu agente de IA.",
    },
    alert: {
      subject: "1 problema novo em acme-notes.lovable.app",
      intro: "O teste de hoje encontrou 1 problema que não estava no teste anterior:",
      problem: "POST /api/checkout → 500 (/pricing)",
      promptLead: "Cole isto no Claude Code, no Cursor ou no Lovable para corrigir:",
      prompt: ["### 1. Uma requisição falhou", "Página: /pricing", "Evidência: POST /api/checkout → 500", "Ache a causa antes de mudar o código."],
      note: "Nada novo quebrou? Nenhum e-mail. O que já estava quebrado não se repete.",
    },
    fix: {
      connect: "GitHub conectado · acme/notes-app",
      steps: ["Lê o código apontado pela evidência", "Corrige cada causa, no estilo do seu projeto", "Roda o seu typecheck, lint e build", "Faz push do branch pearcrow/fix-3f2a9c1e"],
      pr: "Fix 3 production problems found by Pearcrow",
      files: "src/app/dashboard/page.tsx · src/lib/api.ts · src/components/Nav.tsx",
      checks: "Todos os checks passaram",
      merged: "Merge na main feito pela Pearcrow",
      note: "Nada muda no seu código antes do pagamento. Toda mudança é um pull request, com merge só quando os seus checks passam.",
    },
  },
} satisfies Record<Locale, unknown>;

const ADVANCE_MS = 6500;

/** O passo 4 (a correção no GitHub) é do plano mensal: só aparece com ele à venda. */
const STEPS = FOUNDING_PLAN_ON_SALE ? 4 : 3;

export function ProductDemo({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const [tab, setTab] = useState(0);
  const [auto, setAuto] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!auto || !inView || reduce) return;
    const timer = setTimeout(() => setTab((n) => (n + 1) % STEPS), ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [tab, auto, inView, reduce]);

  const pick = (n: number) => {
    setAuto(false);
    setTab(n);
  };

  return (
    <section id="demo" aria-labelledby="demo-heading" className="container-page scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">{t.eyebrow}</p>
        <h2 id="demo-heading" className="mt-3 text-3xl font-bold sm:text-[2.75rem] sm:leading-[1.1]">
          {t.title}
        </h2>
        <p className="mt-4 text-lg text-muted">{t.sub}</p>
      </div>

      <div ref={ref} className="mx-auto mt-10 max-w-4xl">
        <div role="tablist" aria-label={t.eyebrow} className="flex flex-wrap justify-center gap-2">
          {t.tabs.slice(0, STEPS).map((label, i) => (
            <button
              key={label}
              role="tab"
              id={`demo-tab-${i}`}
              aria-selected={tab === i}
              aria-controls="demo-panel"
              onClick={() => pick(i)}
              className={cn("min-h-11 rounded-lg border px-4 text-[15px] font-semibold transition-colors", tab === i ? "border-ink bg-ink text-bg" : "border-line-strong bg-card text-ink hover:bg-surface")}
            >
              {label}
            </button>
          ))}
        </div>

        <div id="demo-panel" role="tabpanel" aria-labelledby={`demo-tab-${tab}`} className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-card shadow-raised">
          <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3">
            <span aria-hidden="true" className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
              <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
              <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-2 truncate rounded-md border border-line bg-bg px-3 py-1 font-mono text-[13px] text-muted">
              {tab === 2 ? <Mail aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /> : <Globe aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}
              {tab === 3 ? "github.com/acme/notes-app/pull/42" : tab === 2 ? "alerts@pearcrow.com" : DEMO_URL}
            </span>
            <span className="hidden shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold sm:inline">{t.tags[tab]}</span>
          </div>

          <div className="relative min-h-[380px] p-5 sm:p-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={tab} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
                {tab === 0 && <CheckPanel t={t.check} reduce={Boolean(reduce)} />}
                {tab === 1 && <ReportPanel t={t.report} />}
                {tab === 2 && <AlertPanel t={t.alert} />}
                {tab === 3 && <FixPanel t={t.fix} reduce={Boolean(reduce)} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

const stagger = (i: number, reduce: boolean) => (reduce ? {} : { initial: { opacity: 0, x: -6 }, animate: { opacity: 1, x: 0 }, transition: { delay: 0.25 + i * 0.45, duration: 0.25 } });

function CheckPanel({ t, reduce }: { t: (typeof COPY)["en"]["check"]; reduce: boolean }) {
  return (
    <div className="space-y-5">
      <p className="flex items-center gap-2 text-lg font-semibold">
        <ScanSearch aria-hidden="true" className="h-5 w-5" />
        {DEMO_URL}
      </p>
      <ul className="space-y-3">
        {t.steps.map((step, i) => (
          <motion.li key={step} {...stagger(i, reduce)} className="flex items-center gap-3 text-[15px]">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-success text-bg">
              <Check aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
            {step}
          </motion.li>
        ))}
      </ul>
      <motion.p {...stagger(t.steps.length, reduce)} className="inline-flex items-center gap-2 rounded-lg bg-[color:var(--brand-red)] px-3 py-1.5 font-mono text-sm font-semibold text-white">
        <FileWarning aria-hidden="true" className="h-4 w-4" />
        {t.found}
      </motion.p>
    </div>
  );
}

function ReportPanel({ t }: { t: (typeof COPY)["en"]["report"] }) {
  return (
    <div className="space-y-4">
      <p className="text-lg font-semibold">{t.title}</p>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {t.items.map((item) => (
          <li key={item.text} className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:gap-3">
            <span className="w-fit shrink-0 rounded-md border border-line-strong px-2 py-0.5 text-xs font-semibold">{item.tag}</span>
            <span className="min-w-0 flex-1 font-mono text-[13px]">{item.text}</span>
            <span className="shrink-0 font-mono text-[13px] text-muted">{item.where}</span>
          </li>
        ))}
      </ul>
      <p className="text-[15px] text-muted">{t.note}</p>
    </div>
  );
}

/** O e-mail do monitor diário: o que quebrou desde ontem e o prompt pronto (o mesmo formato de lib/server/monitors.ts). */
function AlertPanel({ t }: { t: (typeof COPY)["en"]["alert"] }) {
  return (
    <div className="space-y-4">
      <p className="text-lg font-semibold">{t.subject}</p>
      <p className="text-[15px]">{t.intro}</p>
      <p className="w-fit max-w-full break-words rounded-lg bg-[color:var(--brand-red)] px-3 py-1.5 font-mono text-sm font-semibold text-white">{t.problem}</p>
      <p className="text-[15px]">{t.promptLead}</p>
      <div className="space-y-1 rounded-xl border border-line-strong bg-surface p-4 font-mono text-[13px]">
        {t.prompt.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <p className="text-[15px] text-muted">{t.note}</p>
    </div>
  );
}

function FixPanel({ t, reduce }: { t: (typeof COPY)["en"]["fix"]; reduce: boolean }) {
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-3">
        <p className="text-sm font-semibold text-muted">{t.connect}</p>
        <ul className="space-y-2.5">
          {t.steps.map((step, i) => (
            <motion.li key={step} {...stagger(i, reduce)} className="flex items-start gap-3 text-[15px]">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-success text-bg">
                <Check aria-hidden="true" className="h-3 w-3" />
              </span>
              {step}
            </motion.li>
          ))}
        </ul>
      </div>
      <motion.div {...(reduce ? {} : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: 2, duration: 0.3 } })} className="space-y-3 rounded-xl border border-line-strong p-4">
        <p className="flex items-start gap-2 font-semibold">
          <GitPullRequest aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          {t.pr} <span className="font-normal text-muted">#42</span>
        </p>
        <p className="font-mono text-xs text-muted">{t.files}</p>
        <p className="flex items-center gap-2 text-sm">
          <Check aria-hidden="true" className="h-4 w-4 text-success" />
          {t.checks}
        </p>
        <motion.p {...(reduce ? {} : { initial: { opacity: 0, scale: 0.96 }, animate: { opacity: 1, scale: 1 }, transition: { delay: 3, duration: 0.25 } })} className="inline-flex items-center gap-2 rounded-lg bg-[color:var(--brand-green)] px-3 py-1.5 text-sm font-semibold text-white">
          <GitMerge aria-hidden="true" className="h-4 w-4" />
          {t.merged}
        </motion.p>
      </motion.div>
      <p className="text-[15px] text-muted md:col-span-2">{t.note}</p>
    </div>
  );
}
