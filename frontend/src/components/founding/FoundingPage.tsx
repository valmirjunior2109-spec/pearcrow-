import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Mail } from "lucide-react";
import { FaqList } from "@/components/FaqList";
import { Reveal } from "@/components/Reveal";
import { PixelIcon } from "@/components/ui/Pixel";
import { FoundingCheckoutButton } from "@/components/waitlist/FoundingCheckoutButton";
import { FoundingPriceAmount, FoundingPriceText } from "@/components/waitlist/FoundingPrice";
import { WaitlistTracker } from "@/components/waitlist/WaitlistTracker";
import { FOUNDING_COPY } from "@/content/founding";
import { FOUNDING_TERMS_ANCHOR, FREE_CHECK_ANCHOR, PRICING_ANCHOR } from "@/lib/founding";
import { HTML_LANG, localePath, type Locale } from "@/lib/i18n";
import { Swoosh } from "@/components/ui/Swoosh";

/**
 * A página do Pearcrow Monitor nos dois idiomas (no endereço antigo do Founding Customers). O pedido é a assinatura
 * paga (Stripe Checkout em modo assinatura), entregue sem trabalho manual: o monitor liga pelo webhook e o cancelamento
 * é pelo portal do Stripe. O preço vem do Stripe: a página continua estática.
 */
export function FoundingPage({ locale }: { locale: Locale }) {
  const t = FOUNDING_COPY[locale];

  return (
    <div lang={HTML_LANG[locale]}>
      <WaitlistTracker />

      {/* ---------- 1. hero: o pedido principal é a assinatura ---------- */}
      <section aria-labelledby="founding-heading" className="zone-blast zone-hero relative overflow-hidden">
        <Swoosh edge="top" />
        <Swoosh edge="bottom" />
        <div className="container-page relative pb-28 pt-28 text-center sm:pb-36 sm:pt-32">
          <p className="eyebrow justify-center">{t.hero.eyebrow}</p>
          <h1 id="founding-heading" className="mx-auto mt-4 max-w-3xl text-[2.4rem] font-bold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
            {t.hero.title}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted sm:text-xl">{t.hero.sub}</p>
          <div className="mx-auto mt-8 max-w-md">
            <FoundingCheckoutButton label={t.hero.primary} locale={locale} />
          </div>
          <p className="mx-auto mt-3 max-w-md text-[15px] text-muted">
            <strong className="text-ink">
              <FoundingPriceText locale={locale} />
            </strong>
            {t.hero.terms}
          </p>
          <p className="mt-6 text-[15px] text-muted">
            {t.hero.subscribeLead}{" "}
            <Link href={localePath(locale, "/check")} data-cta="founding_hero_check">
              {t.hero.subscribeLink}
            </Link>
          </p>
        </div>
      </section>

      {/* ---------- 2. o problema ---------- */}
      <section aria-labelledby="problem-heading" className="container-page py-16 sm:py-24">
        <Reveal className="max-w-3xl">
          <h2 id="problem-heading" className="text-3xl font-bold sm:text-[2.5rem] sm:leading-[1.1]">
            {t.problem.title}
          </h2>
          <div className="mt-5 space-y-4 text-lg text-muted">
            <p>{t.problem.p1}</p>
            <p>{t.problem.p2}</p>
            <p className="font-semibold text-ink">{t.problem.p3}</p>
          </div>
        </Reveal>
      </section>

      {/* ---------- 3. como funciona depois de assinar, e um e-mail para quem tem dúvida ---------- */}
      <section id={FREE_CHECK_ANCHOR} aria-labelledby="how-heading" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="container-page grid gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div>
            <h2 id="how-heading" className="text-3xl font-bold sm:text-[2.5rem] sm:leading-[1.1]">
              {t.how.title}
            </h2>
            <ol className="mt-8 grid gap-4">
              {t.how.steps.map((step, index) => (
                <li key={step} className="flex gap-4">
                  <span className="font-pixel text-lg text-accent">0{index + 1}</span>
                  <span className="text-lg">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="self-start rounded-md border border-line-strong bg-card p-6 sm:p-8">
            <h3 className="text-xl font-bold">{t.how.questionsTitle}</h3>
            <p className="mt-2 text-muted">{t.how.questionsText}</p>
            <a href={`mailto:${t.how.email}`} data-cta="founding_questions_email" className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold">
              <Mail aria-hidden="true" className="h-4 w-4" />
              {t.how.email}
            </a>
          </div>
        </div>
      </section>

      {/* ---------- 5. o plano de fundador (pago, a partir do dia em que assina) ---------- */}
      <section id={PRICING_ANCHOR} aria-labelledby="plan-heading" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="container-page py-16 sm:py-24">
          <h2 id="plan-heading" className="text-3xl font-bold sm:text-[2.5rem] sm:leading-[1.1]">
            {t.plan.title}
          </h2>
          <p className="mt-3 max-w-2xl text-lg text-muted">{t.plan.lead}</p>
          {/* o produto ainda está no começo: por que o preço vale hoje, antes da lista do que entra */}
          <div className="mt-8 max-w-3xl rounded-md border-2 border-success bg-card p-5 sm:p-6">
            <h3 className="text-xl font-bold">{t.plan.whyTitle}</h3>
            <ul className="mt-4 grid gap-3">
              {t.plan.why.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <div>
              <h3 className="text-xl font-bold text-accent">{t.plan.nowTitle}</h3>
              <ul className="mt-4 grid gap-3">
                {t.plan.nowItems.map((item) => (
                  <li key={item} className="flex items-start gap-3 rounded-md border-2 border-action bg-card p-4">
                    <span aria-hidden="true" className="mt-1 inline-flex h-4 w-4 shrink-0 items-center justify-center text-accent">
                      <PixelIcon name="star" size={14} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xl font-bold">{t.plan.launchTitle}</h3>
              <ul className="mt-4 grid gap-3">
                {t.plan.launchItems.map((item) => (
                  <li key={item} className="flex items-start gap-3 rounded-md border border-line bg-card p-4">
                    <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-10 max-w-md">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <FoundingPriceAmount locale={locale} />
              <span className="text-[15px] text-muted">{t.plan.per}</span>
            </p>
            <div className="mt-4">
              <FoundingCheckoutButton label={t.plan.subscribe} locale={locale} />
            </div>
            <p className="mt-3 text-[15px] text-muted">{t.plan.note}</p>
          </div>
          <div className="mt-8 max-w-2xl border-l-4 border-action bg-accent-soft px-4 py-3 text-[15px]">
            <p>{t.plan.notYet}</p>
          </div>
        </div>
      </section>

      {/* ---------- 6. quem construiu e para quem é ---------- */}
      <section className="container-page grid gap-12 py-16 sm:py-24 lg:grid-cols-2">
        <div className="grid content-start gap-6 rounded-md border border-line-strong bg-card p-6 sm:grid-cols-[auto_1fr] sm:p-8">
          <Image src="/founder/valmir.jpg" alt={t.founder.photoAlt} width={112} height={112} className="h-24 w-24 rounded-md border border-line-strong object-cover sm:h-28 sm:w-28" />
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">{t.founder.title}</h2>
            <div className="mt-4 space-y-4 text-lg text-muted">
              <p>{t.founder.p1}</p>
              <p className="text-ink">{t.founder.p2}</p>
            </div>
            <p className="mt-5 font-semibold">{t.founder.sign}</p>
          </div>
        </div>
        <div>
          <h2 className="text-3xl font-bold sm:text-[2.5rem] sm:leading-[1.1]">{t.who.title}</h2>
          <ul className="mt-8 grid gap-3">
            {t.who.items.map((item) => (
              <li key={item} className="flex items-start gap-3 text-lg">
                <Check aria-hidden="true" className="mt-1.5 h-4 w-4 shrink-0 text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- 7. os detalhes (os mesmos termos de /terms) ---------- */}
      <section aria-labelledby="terms-heading" className="container-page pb-16 sm:pb-24">
        <div className="max-w-3xl rounded-md border border-line-strong bg-card p-6 sm:p-8">
          <h2 id="terms-heading" className="text-2xl font-bold">
            {t.terms.title}
          </h2>
          <ol className="mt-5 grid gap-3 text-[15px]">
            <li className="flex gap-3">
              <span className="font-pixel text-base text-accent">01</span>
              <span>
                <strong>{t.terms.step2a}</strong> <FoundingPriceText locale={locale} />
                {t.terms.step2b}
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-pixel text-base text-accent">02</span>
              <span>{t.terms.step1}</span>
            </li>
            <li className="flex gap-3">
              <span className="font-pixel text-base text-accent">03</span>
              <span>{t.terms.step3}</span>
            </li>
          </ol>
          <p className="mt-4 text-sm">
            <Link href={`/terms#${FOUNDING_TERMS_ANCHOR}`}>{t.terms.full}</Link>
          </p>
        </div>
      </section>

      {/* ---------- 8. dúvidas ---------- */}
      <section aria-labelledby="faq-heading" className="border-t border-line bg-surface">
        <div className="container-page grid gap-8 py-16 sm:py-24 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16">
          <h2 id="faq-heading" className="text-3xl font-bold sm:text-[2.5rem] sm:leading-[1.1]">
            {t.faqTitle}
          </h2>
          <FaqList items={t.faq} />
        </div>
      </section>

      {/* ---------- 9. convite final ---------- */}
      <section aria-labelledby="final-heading" className="container-page py-16 text-center sm:py-24">
        <h2 id="final-heading" className="text-3xl font-bold sm:text-[2.75rem] sm:leading-[1.1]">
          {t.final.title}
        </h2>
        <div className="mx-auto mt-7 max-w-md">
          <FoundingCheckoutButton label={t.final.primary} locale={locale} />
        </div>
        <p className="mx-auto mt-3 max-w-md text-[15px] text-muted">
          <strong className="text-ink">
            <FoundingPriceText locale={locale} />
          </strong>
          {t.hero.terms}
        </p>
        <Link href={localePath(locale, "/check")} data-cta="founding_check" className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-semibold">
          {t.final.check}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
