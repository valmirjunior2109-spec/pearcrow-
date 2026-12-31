import { AlertTriangle, Bot, CircleAlert, CircleCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n";

/**
 * Uma prévia do relatório ao lado do formulário, para quem chega por anúncio ver o que recebe antes de colar a URL.
 * É uma ilustração com um app inventado, e a legenda diz isso. Os problemas são do tipo que o teste encontra de verdade.
 */

type Tone = "fail" | "warn";
interface Issue {
  tone: Tone;
  title: string;
  text: string;
  where: string;
}

const COPY: Record<Locale, { label: string; report: string; problems: string; loads: string; issues: Issue[]; prompt: string }> = {
  en: {
    label: "Example report",
    report: "Report",
    problems: "3 problems",
    loads: "Home page loads · 1.2 s · HTTPS",
    issues: [
      { tone: "fail", title: "Broken page", text: "/pricing shows a 404 screen", where: "linked from the home page" },
      { tone: "fail", title: "JavaScript crash", text: "TypeError: Cannot read properties of undefined (reading 'plan')", where: "/dashboard" },
      { tone: "warn", title: "Failed request", text: "GET /rest/v1/notes → 401", where: "Supabase, on /app" },
    ],
    prompt: "Prompt for your agent, ready to paste: every problem, the evidence and where to start.",
  },
  pt: {
    label: "Exemplo de relatório",
    report: "Relatório",
    problems: "3 problemas",
    loads: "A página inicial abre · 1,2 s · HTTPS",
    issues: [
      { tone: "fail", title: "Página quebrada", text: "/pricing mostra uma tela de 404", where: "link da página inicial" },
      { tone: "fail", title: "Erro de JavaScript", text: "TypeError: Cannot read properties of undefined (reading 'plan')", where: "/dashboard" },
      { tone: "warn", title: "Requisição com erro", text: "GET /rest/v1/notes → 401", where: "Supabase, em /app" },
    ],
    prompt: "Prompt para o seu agente, pronto para colar: todos os problemas, a evidência e por onde começar.",
  },
};

const ICON = { fail: CircleAlert, warn: AlertTriangle } as const;
const TONE = { fail: "text-critical", warn: "text-warning" } as const;

export function ReportPreview({ host, caption, locale = "en" }: { host: string; caption: string; locale?: Locale }) {
  const t = COPY[locale];
  return (
    <figure aria-label={t.label} className="w-full text-left">
      <div className="overflow-hidden rounded-lg border border-line-strong bg-card shadow-pixel-lg">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-bg px-4 py-3">
          <span className="truncate font-mono text-xs text-muted">
            {t.report} · {host}
          </span>
          <span className="shrink-0 rounded-sm border border-critical px-2 py-0.5 text-xs font-semibold text-critical">{t.problems}</span>
        </div>
        <div className="grid gap-3 p-4 sm:p-5">
          <p className="flex items-center gap-2 text-sm">
            <CircleCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-success" />
            <span>{t.loads}</span>
          </p>
          <ul className="grid gap-2.5">
            {t.issues.map(({ tone, title, text, where }) => {
              const Icon = ICON[tone];
              return (
                <li key={title} className="rounded-md border border-line bg-bg p-3">
                  <p className={`flex items-center gap-2 text-sm font-semibold ${TONE[tone]}`}>
                    <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                    {title}
                  </p>
                  <p className="mt-1 break-words font-mono text-[12.5px] text-ink">{text}</p>
                  <p className="mt-0.5 text-xs text-muted">{where}</p>
                </li>
              );
            })}
          </ul>
          <p className="flex items-start gap-2 rounded-md border border-purple-text/40 bg-bg p-3 text-[13px] text-purple-text">
            <Bot aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t.prompt}</span>
          </p>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-[13px] text-muted lg:text-left">{caption}</figcaption>
    </figure>
  );
}
