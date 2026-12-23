import { REPORT_UNLOCK_PRICES } from "@/lib/check/price";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Box,
  Check,
  Database,
  FileSearch,
  KeyRound,
  Lock,
  MousePointerClick,
  Plug,
  ScanSearch,
  ShieldCheck,
  CircleAlert,
  Cloud,
  CloudOff,
  EyeOff,
  Globe,
  TriangleAlert,
  Terminal,
} from "lucide-react";
import type { CSSProperties } from "react";
import { CheckForm } from "@/components/check/CheckForm";
import { HomeHero } from "@/components/home/HomeHero";
import { ProductDemo } from "@/components/home/ProductDemo";
import { STILLWORKS_COMMAND } from "@/components/home/StillworksCommand";
import { TerminalPlayback } from "@/components/home/TerminalPlayback";
import { FaqList } from "@/components/FaqList";
import { Reveal } from "@/components/Reveal";
import { buttonClasses } from "@/components/ui/Button";
import { PixelIcon } from "@/components/ui/Pixel";
import { FoundingPriceAmount, FoundingPriceText } from "@/components/waitlist/FoundingPrice";
import { FoundingCheckoutButton } from "@/components/waitlist/FoundingCheckoutButton";
import { WaitlistTracker } from "@/components/waitlist/WaitlistTracker";
import { HOME_COPY } from "@/content/home";
import { cn } from "@/lib/cn";
import { BILLING_PATH, FOUNDING_PATH, FOUNDING_TERMS_ANCHOR, FOUNDING_PLAN_ON_SALE, MONITOR_ON_SALE, PRICING_ANCHOR, stillworksLink } from "@/lib/founding";
import { HTML_LANG, localePath, type Locale } from "@/lib/i18n";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * A home nos dois idiomas: a estrutura é a mesma, os textos vêm de content/home.tsx.
 *
 * A história, na ordem (2026-12-18): o hero com a promessa e o teste grátis e, ao lado, um relatório de exemplo; o
 * problema; como funciona; preços (uma oferta: o teste grátis e o relatório completo); segurança e privacidade; o
 * roadmap (Check hoje; Monitor, Cloud, Workbench e Agent depois); dúvidas e o convite final, de novo com o teste.
 * Com MONITOR_ON_SALE (lib/founding.ts) em true, voltam o card do Monitor, a seção stillworks vs Cloud e a tela do Monitor.
 *
 * Posicionamento (2026-12-17, docs/marca/posicionamento.md): a Pearcrow é a marca; o stillworks (open source) é a
 * porta para quem usa terminal e agente, o formulário do hero é a porta do Cloud. O que se vende é o relatório
 * completo e o Pearcrow Monitor (US$ 19/mês, automático), em #pricing. As âncoras #how-it-works, #pricing, #faq e
 * #early-access continuam existindo: o cabeçalho e links antigos (README do stillworks, guias, posts) apontam para elas.
 */

const START_ANCHOR = "start";
const EARLY_ACCESS_ANCHOR = "early-access";
const HOW_ANCHOR = "how-it-works";
const ECOSYSTEM_ANCHOR = "ecosystem";
const ECOSYSTEM_ICONS = [Terminal, Cloud];
const PROBLEM_ICONS = [Bot, CloudOff, EyeOff, KeyRound];
const STEP_ICONS = [Plug, ScanSearch, MousePointerClick, FileSearch];
const PRIVACY_ICONS = [KeyRound, ShieldCheck, Box, Database];
const TOOLS = ["Claude Code", "Lovable", "Base44", "Bolt", "Replit", "Cursor", "v0"];


/** O h1 com um trecho em amarelo (se o trecho não estiver no texto, o h1 sai sem marca). */

/**
 * Os dados estruturados da home: o produto (SoftwareApplication, com o plano grátis) e as dúvidas com resposta em
 * texto simples (as que têm link ficam de fora, para o texto do JSON-LD ser igual ao da página).
 */
function homeJsonLd(locale: Locale): string {
  const t = HOME_COPY[locale];
  const url = `${SITE_URL}${localePath(locale, "/")}`;
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url,
      applicationCategory: "DeveloperApplication",
      applicationSubCategory: "Software testing",
      operatingSystem: "Web",
      inLanguage: HTML_LANG[locale],
      description: t.meta.description,
      offers: [
        { "@type": "Offer", name: "Pearcrow Check", price: "0", priceCurrency: "USD" },
        { "@type": "Offer", name: t.plans.report.name, price: String(REPORT_UNLOCK_PRICES[locale].amount / 100), priceCurrency: REPORT_UNLOCK_PRICES[locale].currency.toUpperCase() },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: HTML_LANG[locale],
      mainEntity: t.faq
        .filter((item): item is { q: string; a: string } => typeof item.a === "string")
        .map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ];
  return JSON.stringify(data).replace(/</g, "\\u003c");
}


const H2 = "mt-4 text-3xl font-bold sm:text-[2.75rem] sm:leading-[1.1]";
const PANEL_LABEL = "font-pixel text-[11px] font-bold uppercase tracking-[0.08em] text-muted";

/**
 * A imagem do hero: um terminal com o `stillworks dev` pegando um bug que o agente criou, o relatório indo para o
 * agente e as jornadas passando de novo. É uma ilustração com um app inventado, e a legenda diz isso.
 * Sempre escura (zone-blast), também no tema claro. As linhas do terminal ficam em inglês, como a CLI.
 */
const LINE_STYLE = {
  found: "text-success",
  pass: "text-success font-semibold",
  muted: "text-muted",
  agent: "text-purple-text italic",
  fail: "text-critical font-semibold",
  detail: "pl-4 text-muted",
  report: "pl-4 text-ink",
} as const;

function LoopTerminal({ locale }: { locale: Locale }) {
  const t = HOME_COPY[locale].console;
  return (
    <figure aria-label={t.label} className="zone-blast w-full">
      <div className="overflow-hidden rounded-lg border border-line-strong bg-card text-left shadow-pixel-lg">
        {/* a barra da janela */}
        <div className="flex items-center gap-3 border-b border-line bg-bg px-4 py-2.5">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          </span>
          <span className="truncate font-mono text-xs text-muted">{t.window}</span>
        </div>
        <TerminalPlayback
          className="grid gap-1.5 p-4 font-mono text-[12.5px] leading-relaxed sm:p-5 sm:text-[13.5px]"
          lines={[
            {
              key: "command",
              content: (
                <>
                  <span aria-hidden="true" className="text-muted">$ </span>
                  <span className="font-semibold">{STILLWORKS_COMMAND}</span>
                </>
              ),
            },
            ...t.lines.map(({ kind, text }, index) => ({
              key: index,
              className: cn("flex items-start gap-2", LINE_STYLE[kind], kind === "agent" && "mt-2 font-sans not-italic"),
              content: (
                <>
                  {kind === "agent" && <Bot aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />}
                  <span className="min-w-0 break-words">{text}</span>
                </>
              ),
            })),
          ]}
        />
      </div>
      <figcaption className="mt-3 text-center text-[13px] text-muted lg:text-left">{t.caption}</figcaption>
    </figure>
  );
}

/**
 * A tela do Pearcrow Monitor, na seção do Cloud: uma tela escura do produto (o app monitorado, a verificação do dia,
 * o progresso, os problemas novos e o e-mail). É uma ilustração com um app inventado, e a legenda diz isso.
 * Sempre escura (zone-blast), também no tema claro.
 */
function MonitorConsole({ locale }: { locale: Locale }) {
  const t = HOME_COPY[locale].monitor;
  const last = t.log.length - 1;
  return (
    <figure aria-label={t.label} className="zone-blast w-full">
      <div className="overflow-hidden rounded-lg border border-line-strong bg-card text-left shadow-pixel-lg">
        {/* a barra da janela */}
        <div className="flex items-center gap-3 border-b border-line bg-bg px-4 py-2.5">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          </span>
          <span className="truncate font-mono text-xs text-muted">{t.window}</span>
        </div>

        <div className="grid gap-3 p-3 sm:p-4">
          {/* o projeto conectado */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-bg px-3 py-2.5">
            <span className="flex min-w-0 items-center gap-2">
              <Globe aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
              <span className="text-xs text-muted">{t.project}</span>
              <span className="truncate font-mono text-[13px]">{t.host}</span>
            </span>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-success">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success" />
              {t.connected}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            {/* o agente trabalhando */}
            <div className="rounded-md border border-line bg-bg p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-bold">
                  <Bot aria-hidden="true" className="h-4 w-4 text-purple-text" />
                  {t.agentTitle}
                </p>
                <span className="flex items-center gap-1.5 text-xs text-accent">
                  <span aria-hidden="true" className="console-pulse h-2 w-2 rounded-full bg-yellow" />
                  {t.agentState}
                </span>
              </div>
              <ol className="mt-3 grid gap-2 text-[13px] leading-snug">
                {t.log.map((line, index) => (
                  <li key={line} className={cn("flex items-start gap-2", index === last ? "text-ink" : "text-muted")}>
                    {index === last ? (
                      <span aria-hidden="true" className="console-spin mt-[3px] h-3 w-3 shrink-0 rounded-full border-2 border-yellow border-t-transparent" />
                    ) : (
                      <Check aria-hidden="true" className="mt-px h-3.5 w-3.5 shrink-0 text-success" />
                    )}
                    {line}
                  </li>
                ))}
              </ol>
            </div>

            <div className="grid content-start gap-3">
              {/* o progresso do teste no navegador */}
              <div className="rounded-md border border-line bg-bg p-3">
                <p className={PANEL_LABEL}>{t.progressTitle}</p>
                <p className="mt-1.5 text-[13px]">{t.progressStep}</p>
                <div aria-hidden="true" className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-strong">
                  <div className="console-progress h-full rounded-full bg-action" />
                </div>
              </div>
              {/* os problemas encontrados */}
              <div className="rounded-md border border-line bg-bg p-3">
                <p className={PANEL_LABEL}>
                  {t.issuesTitle} · <span className="text-critical">{t.issues.length}</span>
                </p>
                <ul className="mt-2 grid gap-2 text-[12.5px] leading-snug">
                  {t.issues.map(({ level, text }) => (
                    <li key={text} className="flex items-start gap-2">
                      {level === "critical" ? (
                        <CircleAlert aria-hidden="true" className="mt-px h-3.5 w-3.5 shrink-0 text-critical" />
                      ) : (
                        <TriangleAlert aria-hidden="true" className="mt-px h-3.5 w-3.5 shrink-0 text-warning" />
                      )}
                      <span className="font-mono">{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* o relatório */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-bg px-3 py-2.5">
            <span className="flex min-w-0 items-start gap-2">
              <FileSearch aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span className="text-[13px]">
                <strong>{t.reportTitle}:</strong> <span className="text-muted">{t.reportText}</span>
              </span>
            </span>
            <span aria-hidden="true" className="rounded-full bg-yellow px-3 py-1 text-xs font-bold text-black">
              {t.reportAction}
            </span>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-[13px] text-muted lg:text-left">{t.caption}</figcaption>
    </figure>
  );
}

export function HomePage({ locale }: { locale: Locale }) {
  const t = HOME_COPY[locale];
  const to = (path: string) => localePath(locale, path);
  const startHref = `#${START_ANCHOR}`;

  return (
    <div lang={HTML_LANG[locale]}>
      <WaitlistTracker />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: homeJsonLd(locale) }} />

      {/* ---------- 1. hero: a promessa e o teste grátis; embaixo, o fluxo do produto (páginas → resultado → agente) ---------- */}
      <HomeHero locale={locale} tools={TOOLS} />

      {/* ---------- 1b. demonstração: teste grátis → relatório → correção no GitHub ---------- */}
      <ProductDemo locale={locale} />

      {/* ---------- 2. o problema: por que um app feito com IA quebra sem ninguém ver ---------- */}
      <section aria-labelledby="problem-heading" className="container-page pt-20 sm:pt-28">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">{t.problem.eyebrow}</p>
          <h2 id="problem-heading" className={H2}>
            {t.problem.title}
          </h2>
        </Reveal>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.problem.items.map(({ title, text }, index) => {
            const Icon = PROBLEM_ICONS[index];
            return (
              <Reveal as="li" key={title} delay={index * 70} className="rounded-md border border-line bg-card p-5">
                <Icon aria-hidden="true" className="h-6 w-6 text-critical" />
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 text-[15px] text-muted">{text}</p>
              </Reveal>
            );
          })}
        </ul>
      </section>

      {/* ---------- 3. como funciona: a tela do Monitor e os quatro passos ---------- */}
      <section id={HOW_ANCHOR} aria-labelledby="how-heading" className="container-page scroll-mt-20 py-20 sm:py-28">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">{t.how.eyebrow}</p>
            <h2 id="how-heading" className={H2}>
              {t.how.title}
            </h2>
            <p className="mt-4 text-lg text-muted">{t.how.sub}</p>
          </Reveal>
          {MONITOR_ON_SALE && (
            <Reveal delay={120}>
              <MonitorConsole locale={locale} />
            </Reveal>
          )}
        </div>
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.how.steps.map(({ title, text }, index) => {
            const Icon = STEP_ICONS[index];
            return (
              <Reveal as="li" key={title} delay={index * 70} className="flex flex-col rounded-md border border-line bg-card p-5">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-2xl font-extrabold text-accent">0{index + 1}</span>
                  <span aria-hidden="true" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface">
                    <Icon className="h-5 w-5 text-purple-text" />
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 text-[15px] text-muted">{text}</p>
              </Reveal>
            );
          })}
        </ol>
        <p className="mt-8 flex max-w-3xl items-start gap-2 text-[15px]">
          <PixelIcon name="pass" size={14} className="mt-1 shrink-0 text-success" />
          {t.how.today}
        </p>
      </section>

      {/* ---------- 4. stillworks e Pearcrow Cloud: enquanto constrói e depois do deploy ---------- */}
      {MONITOR_ON_SALE && (
      <section id={ECOSYSTEM_ANCHOR} aria-labelledby="ecosystem-heading" className="container-page scroll-mt-20 pb-20 sm:pb-28">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">{t.ecosystem.eyebrow}</p>
            <h2 id="ecosystem-heading" className={H2}>
              {t.ecosystem.title}
            </h2>
            <p className="mt-4 text-lg text-muted">{t.ecosystem.sub}</p>
          </Reveal>
          {/* o stillworks em ação: um terminal com o `stillworks dev` pegando um bug que o agente criou */}
          <Reveal delay={120}>
            <LoopTerminal locale={locale} />
          </Reveal>
        </div>
        <ul className="mt-12 grid gap-4 lg:grid-cols-2">
          {t.ecosystem.cards.map(({ name, status, text, cta }, index) => {
            const Icon = ECOSYSTEM_ICONS[index];
            const href = index === 0 ? stillworksLink("home_ecosystem") : startHref;
            return (
              <Reveal as="li" key={name} delay={index * 70} className={cn("flex flex-col rounded-md border bg-card p-5", index === 0 ? "border-accent" : "border-line")}>
                <div className="flex items-center justify-between gap-3">
                  <span aria-hidden="true" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface">
                    <Icon className="h-5 w-5 text-purple-text" />
                  </span>
                  <span className={cn("tag", index === 2 ? "" : "tag-purple")}>{status}</span>
                </div>
                <h3 className="mt-4 text-xl font-bold">{name}</h3>
                <p className="mt-1.5 flex-1 text-[15px] text-muted">{text}</p>
                {cta && (
                  <a
                    href={href}
                    data-cta={index === 0 ? "ecosystem_stillworks" : "ecosystem_cloud"}
                    className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-semibold text-accent"
                  >
                    {cta}
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </a>
                )}
              </Reveal>
            );
          })}
        </ul>
      </section>
      )}

      {/* ---------- 5. preços: o teste grátis, o relatório completo e o Monitor ---------- */}
      <section id={PRICING_ANCHOR} aria-labelledby="pricing-heading" className="container-page scroll-mt-20 py-20 sm:py-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{t.plans.eyebrow}</p>
          <h2 id="pricing-heading" className={H2}>
            {t.plans.title}
          </h2>
          <p className="mt-4 text-lg text-muted">{t.plans.sub}</p>
        </Reveal>
        <div className={cn("mx-auto mt-12 grid gap-6", FOUNDING_PLAN_ON_SALE ? "max-w-6xl lg:grid-cols-3" : "max-w-4xl lg:grid-cols-2")}>
          {/* grátis */}
          <div className="flex flex-col rounded-md border-2 border-action bg-card p-6 shadow-pixel-lg sm:p-8">
            <h3 className="text-xl font-bold">{t.plans.free.name}</h3>
            <p className="mt-1 text-[15px] text-muted">{t.plans.free.tagline}</p>
            <p className="mt-5 text-5xl font-extrabold tracking-[-0.04em]">{t.plans.free.price}</p>
            <ul className="mt-6 grid gap-3">
              {t.plans.free.items.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-8">
              <a href={startHref} data-cta="pricing_free_check" className={buttonClasses("primary", "lg", "w-full")}>
                {t.plans.free.cta}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </a>
              <p className="mt-3 text-sm text-muted">{t.plans.free.note}</p>
            </div>
          </div>

          {/* o relatório completo pago: a única oferta. Desbloqueia no próprio relatório, depois do resumo grátis */}
          <div className="flex flex-col rounded-md border border-line-strong bg-card p-6 sm:p-8">
            <h3 className="flex items-center gap-2 text-xl font-bold">
              <Lock aria-hidden="true" className="h-5 w-5 text-accent" />
              {t.plans.report.name}
            </h3>
            <p className="mt-1 text-[15px] text-muted">{t.plans.report.tagline}</p>
            <p className="mt-5 flex flex-wrap items-baseline gap-x-3">
              <span className="text-5xl font-extrabold tracking-[-0.04em]">{t.plans.report.price}</span>
              <span className="text-muted">{t.plans.report.cadence}</span>
            </p>
            <ul className="mt-6 grid gap-3">
              {t.plans.report.items.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-8">
              <Link href={to("/check/example")} data-cta="pricing_example_report" className={buttonClasses("secondary", "lg", "w-full")}>
                {t.plans.report.cta}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <p className="mt-3 text-sm text-muted">{t.plans.report.note}</p>
            </div>
          </div>

          {/* o Plano Fundador (US$ 19/mês): pagar antes de testar, com o Monitor hoje e o roadmap no mesmo preço */}
          {FOUNDING_PLAN_ON_SALE && (
          <div id="founding-plan" className="scroll-mt-24">
          <div className="flex h-full flex-col rounded-md border border-line-strong bg-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold">{t.plans.founding.name}</h3>
              <span className="border border-accent px-2 py-0.5 font-pixel text-xs uppercase tracking-[0.06em] text-accent">{t.plans.founding.badge}</span>
            </div>
            <p className="mt-1 text-[15px] text-muted">{t.plans.founding.tagline}</p>
            {/* o preço vem do Stripe (/api/founding/price): a home continua estática */}
            <p className="mt-5 flex min-h-12 flex-wrap items-baseline gap-x-2">
              <FoundingPriceAmount locale={locale} />
            </p>
            <p className="mt-4 border-l-4 border-success bg-accent-soft px-4 py-3 text-[15px]">{t.plans.founding.first}</p>
            <p className="mt-5 font-semibold">{t.plans.founding.perksTitle}</p>
            <ul className="mt-3 grid gap-2.5 text-[15px]">
              {t.plans.founding.perks.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <PixelIcon name="star" size={14} className="mt-1 shrink-0 text-accent" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[15px] text-muted">
              {t.plans.founding.launchTitle} {t.plans.founding.launchPerks.map((item, i) => (i ? item.charAt(0).toLowerCase() + item.slice(1) : item)).join("; ")}.
            </p>
            <div className="mt-auto pt-7">
              <div>
                <FoundingCheckoutButton label={t.plans.founding.cta} locale={locale} />
              </div>
              <p className="mt-3 text-sm text-muted">
                {t.plans.founding.secure} <Link href={to(BILLING_PATH)}>{BILLING_PATH}</Link>. <Link href={`/terms#${FOUNDING_TERMS_ANCHOR}`}>{t.plans.founding.terms}</Link>.
              </p>
              <Link href={to(FOUNDING_PATH)} data-cta="home_founding_details" className="mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold">
                {t.plans.founding.details}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>
          </div>
          )}
        </div>
      </section>

      {/* ---------- 6. segurança e privacidade: uma faixa curta, com o link para a política inteira ---------- */}
      <section id="privacy" aria-labelledby="privacy-heading" className="container-page pb-20 sm:pb-28">
        <div className="rounded-md border border-line bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="privacy-heading" className="text-2xl font-bold">
              {t.privacy.title}
            </h2>
            <Link href="/privacy" className="inline-flex min-h-11 items-center gap-1.5 font-semibold">
              {t.privacy.link}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.privacy.points.map((point, index) => {
              const Icon = PRIVACY_ICONS[index];
              return (
                <li key={point} className="flex items-start gap-3 text-[15px]">
                  <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                  {point}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ---------- 7. roadmap: o que existe hoje (uma oferta) e para onde a Pearcrow vai ---------- */}
      <section id="roadmap" aria-labelledby="roadmap-heading" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="container-page py-20 sm:py-28">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">{t.roadmap.eyebrow}</p>
            <h2 id="roadmap-heading" className={H2}>
              {t.roadmap.title}
            </h2>
            <p className="mt-4 text-lg text-muted">{t.roadmap.sub}</p>
          </Reveal>
          <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {t.roadmap.stages.map(({ name, status, text }, index) => (
              <Reveal as="li" key={name} delay={index * 70} className={cn("flex flex-col rounded-md bg-card p-5", index === 0 ? "border-2 border-success" : "border border-line")}>
                <span className={cn("font-pixel text-xs font-bold uppercase tracking-[0.06em]", index === 0 ? "text-success" : "text-muted")}>
                  {String(index + 1).padStart(2, "0")} · {status}
                </span>
                <h3 className="mt-3 text-lg font-bold">{name}</h3>
                <p className={cn("mt-1.5 text-[15px]", index === 0 ? "text-ink" : "text-muted")}>{text}</p>
              </Reveal>
            ))}
          </ol>
          <p className="mt-8 max-w-3xl text-[15px] text-muted">
            {t.roadmap.engine}{" "}
            <a href={stillworksLink("home_roadmap")} data-cta="roadmap_stillworks" className="font-semibold">
              {t.roadmap.engineLink}
            </a>
          </p>
          {FOUNDING_PLAN_ON_SALE && (
            <div className="mt-8 flex max-w-3xl flex-col gap-4 rounded-md border-2 border-action bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">{t.roadmap.lockTitle}</p>
                <p className="mt-1 text-[15px] text-muted">{t.roadmap.lockText}</p>
              </div>
              <a href="#founding-plan" data-cta="roadmap_founding" className={buttonClasses("primary", "md", "shrink-0")}>
                {t.roadmap.lockCta}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </a>
            </div>
          )}
        </div>
      </section>

      {/* ---------- 8. dúvidas ---------- */}
      <section id="faq" aria-labelledby="faq-heading" className="border-y border-line bg-surface">
        <div className="container-page grid gap-8 py-20 sm:py-28 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16">
          <h2 id="faq-heading" className="text-3xl font-bold sm:text-[2.75rem] sm:leading-[1.1]">
            {t.faqTitle}
          </h2>
          <FaqList items={t.faq} />
        </div>
      </section>

      {/* ---------- 9. convite final: o teste grátis; ao lado, o Monitor para quem já quer o teste todo dia ---------- */}
      <section id={EARLY_ACCESS_ANCHOR} aria-labelledby="final-heading" className="container-page scroll-mt-20 py-20 sm:py-28">
        <div className={cn("zone-red grid items-start gap-10 rounded-[28px] p-6 sm:p-12", FOUNDING_PLAN_ON_SALE && "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14")}>
          <div>
            <h2 id="final-heading" className="text-3xl font-bold sm:text-[2.75rem] sm:leading-[1.1]">
              {t.final.title}
            </h2>
            <p className="mt-4 max-w-prose text-lg text-muted">{t.final.text}</p>
            <CheckForm source="home_final" locale={locale} submitLabel={t.hero.ctaPrimary} className="mt-6 max-w-xl" />
            {MONITOR_ON_SALE && (
            <p className="mt-5 text-[15px] text-muted">
              {t.final.signupLead}{" "}
              <Link href="/check/signup" data-cta="home_signup_test" className="font-semibold text-accent">
                {t.final.signupLink}
              </Link>
            </p>
            )}
          </div>
          {FOUNDING_PLAN_ON_SALE && (
          <div className="lg:border-l lg:border-line lg:pl-10">
            <h3 className="text-xl font-semibold">{t.final.checkTitle}</h3>
            <p className="mt-2 text-[15px] text-muted">{t.final.checkText}</p>
            <div className="mt-5 max-w-md">
              <FoundingCheckoutButton label={t.final.submit} locale={locale} />
              <p className="mt-3 text-[15px] text-muted">
                <strong className="text-ink">
                  <FoundingPriceText locale={locale} />
                </strong>
                {t.final.terms}
              </p>
            </div>
          </div>
          )}
        </div>
      </section>
    </div>
  );
}
