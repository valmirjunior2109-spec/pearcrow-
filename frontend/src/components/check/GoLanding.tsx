import { REPORT_UNLOCK_PRICES } from "@/lib/check/price";
import Image from "next/image";
import { Bot, Film, ListChecks } from "lucide-react";
import { CheckForm } from "@/components/check/CheckForm";
import { CheckStatsLine } from "@/components/check/CheckStatsLine";
import { ReportPreview } from "@/components/check/ReportPreview";
import { WaitlistTracker } from "@/components/waitlist/WaitlistTracker";
import { HTML_LANG, type Locale } from "@/lib/i18n";
import { PLATFORMS, platformBySlug } from "@/lib/platforms";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

/**
 * As páginas de destino dos anúncios (Google Ads, Reddit Ads): /go/<ferramenta> e /go/app, e as mesmas em
 * português em /pt/go/... Uma ação só (colar a URL), a promessa do anúncio repetida, uma prévia do relatório ao lado
 * e quem está por trás. Fora da busca (noindex) e do sitemap: a página de busca de cada ferramenta é /app-checker/<slug>.
 */

export const GENERIC_GO = "app";
export const GO_SLUGS = [GENERIC_GO, ...PLATFORMS.map((p) => p.slug)];

const COPY = {
  en: {
    genericTitle: "Is your AI-built app broken right now?",
    genericSub: "Your agent changed 40 files yesterday. Did signup survive? Paste your app's URL: a real browser opens every page and shows you what's broken, in one to two minutes.",
    title: (name: string) => `Is your ${name} app broken right now?`,
    sub: "Your last prompt may have broken a page you didn't touch. Paste your app's URL: a real browser opens every page and shows you what's broken, in one to two minutes.",
    submit: "Check my app free",
    built: "Built by",
    founder: `founder of ${SITE_NAME}. Questions:`,
    caption: "Example report for a made-up app. Yours shows what we find on your pages.",
    getsTitle: "What you get",
    gets: [
      { icon: ListChecks, title: "What broke, and where", text: "Crashes, failed requests, 404 screens and pages that don't load, each with the page and the error." },
      { icon: Bot, title: "A prompt for your agent", text: "Paste it into Lovable, Cursor or Claude Code: every problem, the evidence and where to start." },
      { icon: Film, title: "A replay of the visit", text: "An animated GIF of every page we opened, with the one that broke marked in red." },
    ],
    price: `The summary is free: how many problems, what kind, and the most serious one in full. The full report, with every problem, the agent prompt and the replay, is a one-time ${REPORT_UNLOCK_PRICES.en.label}.`,
  },
  pt: {
    genericTitle: "Seu app feito com IA está quebrado agora?",
    genericSub: "Seu agente mudou 40 arquivos ontem. O cadastro sobreviveu? Cole a URL do seu app: um navegador de verdade abre cada página e mostra o que está quebrado, em um a dois minutos.",
    title: (name: string) => `Seu app do ${name} está quebrado agora?`,
    sub: "Seu último prompt pode ter quebrado uma página que você nem mexeu. Cole a URL do seu app: um navegador de verdade abre cada página e mostra o que está quebrado, em um a dois minutos.",
    submit: "Testar meu app grátis",
    built: "Feito por",
    founder: `fundador da ${SITE_NAME}. Dúvidas:`,
    caption: "Exemplo de relatório de um app inventado. O seu mostra o que encontrarmos nas suas páginas.",
    getsTitle: "O que você recebe",
    gets: [
      { icon: ListChecks, title: "O que quebrou, e onde", text: "Erros de JavaScript, requisições com erro, telas de 404 e páginas que não abrem, cada um com a página e o erro." },
      { icon: Bot, title: "Um prompt para o seu agente", text: "Cole no Lovable, no Cursor ou no Claude Code: todos os problemas, a evidência e por onde começar." },
      { icon: Film, title: "Um replay da visita", text: "Um GIF animado de cada página que abrimos, com a que quebrou marcada em vermelho." },
    ],
    price: `O resumo é grátis: quantos problemas, de que tipo, e o mais grave por inteiro. O relatório completo, com todos os problemas, o prompt para o agente e o replay, custa ${REPORT_UNLOCK_PRICES.pt.label}, pagamento único.`,
  },
} satisfies Record<Locale, unknown>;

/** O texto de uma página de anúncio, ou null se o endereço não existe. */
export function goCopy(slug: string, locale: Locale) {
  const t = COPY[locale];
  if (slug === GENERIC_GO) return { title: t.genericTitle, sub: t.genericSub, example: locale === "pt" ? "meuapp.vercel.app" : "myapp.vercel.app" };
  const platform = platformBySlug(slug);
  if (!platform) return null;
  return { title: t.title(platform.name), sub: t.sub, example: locale === "pt" ? platform.example.replace("myapp", "meuapp") : platform.example };
}

export function GoLanding({ slug, locale }: { slug: string; locale: Locale }) {
  const t = COPY[locale];
  const copy = goCopy(slug, locale);
  if (!copy) return null;
  return (
    <div lang={HTML_LANG[locale]}>
      <WaitlistTracker />
      <section aria-labelledby="go-heading" className="zone-blast zone-hero relative overflow-hidden border-b border-line">
        <div className="container-page grid items-center gap-12 pb-16 pt-10 sm:pb-20 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-14">
          <div className="text-center lg:text-left">
            <h1 id="go-heading" className="text-[2.3rem] font-extrabold leading-[1.06] tracking-[-0.02em] sm:text-5xl">
              {copy.title}
            </h1>
            <p className="mx-auto mt-5 max-w-[56ch] text-lg text-muted lg:mx-0">{copy.sub}</p>
            <div className="mx-auto mt-8 max-w-xl text-left lg:mx-0">
              <CheckForm source={`go_${locale === "pt" ? "pt_" : ""}${slug}`} locale={locale} placeholder={copy.example} submitLabel={t.submit} />
            </div>
            <CheckStatsLine className="mx-auto mt-4 max-w-xl lg:mx-0" locale={locale} />
            <p className="mx-auto mt-6 flex max-w-xl items-center justify-center gap-3 text-sm text-muted lg:mx-0 lg:justify-start">
              <Image src="/founder/valmir.jpg" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full border border-line-strong object-cover" />
              <span>
                {t.built} <span className="font-semibold text-ink">Valmir</span>, {t.founder}{" "}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-ink">
                  {SUPPORT_EMAIL}
                </a>
              </span>
            </p>
          </div>
          <ReportPreview host={copy.example.replace(/^(my|meu)app/, "acme-notes")} caption={t.caption} locale={locale} />
        </div>
      </section>

      <section aria-labelledby="gets-heading" className="container-page py-14 sm:py-20">
        <h2 id="gets-heading" className="text-2xl font-bold sm:text-3xl">
          {t.getsTitle}
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {t.gets.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-md border border-line bg-card p-5">
              <Icon aria-hidden="true" className="h-6 w-6 text-accent" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1.5 text-[15px] text-muted">{text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-[15px] text-muted">{t.price}</p>
      </section>
    </div>
  );
}
