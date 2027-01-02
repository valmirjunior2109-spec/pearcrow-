import Link from "next/link";
import { Check } from "lucide-react";
import { CheckForm } from "@/components/check/CheckForm";
import { FaqList } from "@/components/FaqList";
import { InstallSnippet } from "@/components/home/InstallSnippet";
import { buttonClasses } from "@/components/ui/Button";
import { WaitlistTracker } from "@/components/waitlist/WaitlistTracker";
import { HOME_COPY } from "@/content/home";
import { CLOUD_PATH, CLOUD_PRICE_CENTS } from "@/lib/cloud";
import { PRICING_ANCHOR, STILLWORKS_URL } from "@/lib/founding";
import { HTML_LANG, localePath, type Locale } from "@/lib/i18n";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * A home nos dois idiomas: a estrutura é a mesma, os textos vêm de content/home.tsx.
 * A história, na ordem (2027-01-01): o cliente que não conseguiu pagar e o Cloud; o script grátis; como instalar; o post para pedir ajuda; grátis e Cloud;
 * o teste por URL para quem não quer instalar; dúvidas. As âncoras #how-it-works, #pricing, #start e #faq continuam
 * existindo: o cabeçalho e links antigos apontam para elas.
 */

/** Os dados estruturados: o produto e as dúvidas com resposta em texto simples (as que têm link ficam de fora). */
function homeJsonLd(locale: Locale): string {
  const t = HOME_COPY[locale];
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: `${SITE_URL}${localePath(locale, "/")}`,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      inLanguage: HTML_LANG[locale],
      description: t.meta.description,
      license: `${STILLWORKS_URL}/blob/main/LICENSE`,
      offers: [
        { "@type": "Offer", name: "Open source", price: "0", priceCurrency: "USD" },
        { "@type": "Offer", name: "Pearcrow Cloud", price: String(CLOUD_PRICE_CENTS / 100), priceCurrency: "USD", url: `${SITE_URL}${localePath(locale, CLOUD_PATH)}` },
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

const H2 = "text-3xl font-bold sm:text-[2.5rem] sm:leading-[1.1]";

/** O painel do script, com problemas inventados (a legenda diz isso). */
function PanelExample({ locale }: { locale: Locale }) {
  const t = HOME_COPY[locale].panel;
  return (
    <figure aria-label={t.label} lang="en" className="mx-auto w-full max-w-md">
      <div className="overflow-hidden rounded-2xl border border-line-strong bg-card shadow-raised">
        <p className="border-b border-line px-5 py-4 font-bold">
          <span aria-hidden="true">🍐 </span>
          {t.title}
        </p>
        <ul className="divide-y divide-line px-5">
          {t.items.map(({ title, where, why }) => (
            <li key={title} className="py-4">
              <p className="font-bold text-critical">{title}</p>
              <p className="mt-2 break-words rounded-md bg-accent-soft px-2.5 py-1.5 font-mono text-[13px]">{where}</p>
              <p className="mt-2 text-[15px] text-muted">{why}</p>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="border-t border-line px-5 py-4">
          <span className="inline-block rounded-lg bg-ink px-3.5 py-2 text-[14px] font-semibold text-bg">{t.copy}</span>
        </div>
      </div>
      <figcaption lang={HTML_LANG[locale]} className="mt-3 text-center text-[13px] text-muted">
        {t.caption}
      </figcaption>
    </figure>
  );
}

export function HomePage({ locale }: { locale: Locale }) {
  const t = HOME_COPY[locale];
  const [before, after] = t.hero.h1.split(t.hero.h1Mark);

  return (
    <div lang={HTML_LANG[locale]}>
      <WaitlistTracker />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: homeJsonLd(locale) }} />

      {/* ---------- 1. a promessa, o script e o painel ---------- */}
      <section aria-labelledby="hero-heading" className="zone-blast zone-hero -mt-[84px] pt-[84px]">
        <div className="container-page grid items-center gap-12 pb-20 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <div className="min-w-0">
          <p className="font-semibold text-accent">{t.hero.tag}</p>
          <h1 id="hero-heading" className="mt-4 text-4xl font-bold leading-[1.05] sm:text-[3.5rem]">
            {before}
            <span className="hero-mark">{t.hero.h1Mark}</span>
            {after}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">{t.hero.sub}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href={localePath(locale, CLOUD_PATH)} data-cta="hero_cloud" className={buttonClasses("primary", "lg", "w-full sm:w-auto")}>
              {t.hero.cloud}
            </Link>
            <p className="text-[15px] text-muted">{t.hero.cloudNote}</p>
          </div>
          <a href="#install" data-cta="hero_script" className="mt-3 inline-flex min-h-11 items-center font-semibold">
            {t.hero.free}
          </a>
        </div>
        <PanelExample locale={locale} />
        </div>
      </section>

      {/* ---------- o começo grátis: o script na própria tela ---------- */}
      <section id="install" aria-labelledby="install-heading" className="container-page scroll-mt-24 py-16 sm:py-20">
        <div className="max-w-3xl">
          <h2 id="install-heading" className={H2}>
            {t.hero.freeTitle}
          </h2>
          <p className="mb-6 mt-4 text-lg text-muted">{t.hero.freeNote}</p>
          <InstallSnippet place="hero" locale={locale} />
        </div>
      </section>

      {/* ---------- 2. como instalar ---------- */}
      <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="container-page py-16 sm:py-24">
          <h2 id="how-heading" className={H2}>
            {t.how.title}
          </h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {t.how.steps.map(({ title, text }, index) => (
              <li key={title}>
                <h3 className="text-xl font-bold">
                  <span className="text-accent">{index + 1}.</span> {title}
                </h3>
                <p className="mt-2 text-muted">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-3xl font-semibold">{t.how.visitors}</p>
        </div>
      </section>

      {/* ---------- 3. compartilhar para pedir ajuda ---------- */}
      <section aria-labelledby="share-heading" className="container-page grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 id="share-heading" className={H2}>
            {t.share.title}
          </h2>
          <p className="mt-4 text-lg text-muted">{t.share.text}</p>
          <Link href="/e?k=rate_limit&a=checkout&s=429&n=3" data-cta="home_share_example" className="mt-4 inline-flex min-h-11 items-center font-semibold">
            {t.share.link}
          </Link>
        </div>
        <blockquote aria-label={t.share.label} lang="en" className="grid gap-3 rounded-2xl border border-line-strong bg-card p-6 text-[17px]">
          {t.share.post.map((line, index) => (
            <p key={line} className={index === 1 ? "font-bold" : undefined}>
              {line}
            </p>
          ))}
        </blockquote>
      </section>

      {/* ---------- 4. grátis e Cloud ---------- */}
      <section id={PRICING_ANCHOR} aria-labelledby="pricing-heading" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="container-page py-16 sm:py-24">
          <h2 id="pricing-heading" className={H2}>
            {t.plans.title}
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-muted">{t.plans.sub}</p>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col rounded-2xl border-2 border-action bg-card p-6 sm:p-8">
              <h3 className="text-xl font-bold">{t.plans.free.name}</h3>
              <p className="mt-1 text-muted">{t.plans.free.tagline}</p>
              <p className="mt-5 text-4xl font-extrabold">{t.plans.free.price}</p>
              <ul className="mt-6 grid gap-3">
                {t.plans.free.items.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8">
                <a href="#install" data-cta="pricing_script" className={buttonClasses("primary", "lg", "w-full")}>
                  {t.plans.free.cta}
                </a>
              </div>
            </div>
            <div className="flex flex-col rounded-2xl border border-line-strong bg-card p-6 sm:p-8">
              <h3 className="text-xl font-bold">{t.plans.cloud.name}</h3>
              <p className="mt-1 text-muted">{t.plans.cloud.tagline}</p>
              <p className="mt-5 flex flex-wrap items-baseline gap-x-2">
                <span className="text-4xl font-extrabold">{t.plans.cloud.price}</span>
                <span className="text-muted">{t.plans.cloud.cadence}</span>
              </p>
              <ul className="mt-6 grid gap-3">
                {t.plans.cloud.items.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8 text-center">
                <Link href={localePath(locale, CLOUD_PATH)} data-cta="pricing_cloud" className={buttonClasses("secondary", "lg", "w-full")}>
                  {t.plans.cloud.cta}
                </Link>
                <Link href={localePath(locale, `${CLOUD_PATH}/example`)} data-cta="pricing_cloud_example" className="mt-3 inline-flex min-h-11 items-center font-semibold">
                  {t.plans.cloud.example}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 5. o teste por URL ---------- */}
      <section id="start" aria-labelledby="check-heading" className="container-page scroll-mt-20 py-16 sm:py-24">
        <div className="max-w-2xl">
          <h2 id="check-heading" className={H2}>
            {t.check.title}
          </h2>
          <p className="mb-6 mt-4 text-lg text-muted">{t.check.text}</p>
          <CheckForm source="home_check" locale={locale} submitLabel={t.check.submit} />
        </div>
      </section>

      {/* ---------- 6. dúvidas ---------- */}
      <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20 border-t border-line">
        <div className="container-page grid gap-8 pt-16 sm:pt-24 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-16">
          <h2 id="faq-heading" className={H2}>
            {t.faqTitle}
          </h2>
          <FaqList items={t.faq} />
        </div>
      </section>
    </div>
  );
}
