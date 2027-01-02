import Link from "next/link";
import { Check } from "lucide-react";
import { CloudLinkForm, CloudStartForm } from "@/components/cloud/CloudForms";
import { AgentRules, CloudDashboard } from "@/components/cloud/CloudDashboard";
import { buttonClasses } from "@/components/ui/Button";
import { WaitlistTracker } from "@/components/waitlist/WaitlistTracker";
import { CLOUD_COPY } from "@/content/cloud";
import { CLOUD_PATH, type CloudIssue } from "@/lib/cloud";
import { HTML_LANG, localePath, type Locale } from "@/lib/i18n";

const H2 = "text-3xl font-bold sm:text-4xl";

/** /cloud e /pt/cloud: o começo grátis, os planos e o que ele não faz. */
export function CloudPage({ locale }: { locale: Locale }) {
  const t = CLOUD_COPY[locale];
  return (
    <div lang={HTML_LANG[locale]}>
      <WaitlistTracker />
      <section aria-labelledby="cloud-heading" className="zone-blast zone-hero -mt-[84px] pt-[84px]">
        <div className="container-page grid gap-12 pb-20 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
          <div className="min-w-0">
            <h1 id="cloud-heading" className="text-4xl font-bold leading-[1.08] sm:text-5xl">
              {t.h1}
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">{t.lead}</p>
            <ul className="mt-8 grid max-w-xl gap-3">
              {t.includes.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>
            <Link href={localePath(locale, `${CLOUD_PATH}/example`)} data-cta="cloud_example" className="mt-6 inline-flex min-h-11 items-center font-semibold">
              {t.example}
            </Link>
          </div>
          <div id="subscribe" className="scroll-mt-28 self-start rounded-2xl border border-line-strong bg-card p-6 shadow-raised sm:p-8">
            <h2 className="mb-5 text-xl font-bold">{t.form.title}</h2>
            <CloudStartForm locale={locale} place="cloud" />
            <Link href={localePath(locale, "/security")} data-cta="cloud_security" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold">
              {t.securityLink}
            </Link>
          </div>
        </div>
      </section>
      <section aria-labelledby="cloud-how" className="border-y border-line bg-surface">
        <div className="container-page py-16 sm:py-20">
          <h2 id="cloud-how" className={H2}>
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
        </div>
      </section>
      <section id="plans" aria-labelledby="cloud-plans" className="container-page scroll-mt-20 py-16 sm:py-20">
        <h2 id="cloud-plans" className={H2}>
          {t.plans.title}
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-muted">{t.plans.sub}</p>
        <CloudPlans locale={locale} startHref="#subscribe" />
      </section>
      <section aria-labelledby="cloud-rules" className="border-y border-line bg-surface">
        <div className="container-page py-16 sm:py-20">
          <h2 id="cloud-rules" className={H2}>
            {t.dash.rules.title}
          </h2>
          <AgentRules locale={locale} />
        </div>
      </section>
      <section aria-labelledby="cloud-limits" className="container-page grid gap-12 pt-16 sm:pt-20 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div>
          <h2 id="cloud-limits" className={H2}>
            {t.limitsTitle}
          </h2>
          <ul className="mt-6 grid max-w-2xl list-disc gap-3 pl-5">
            {t.limits.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-8 max-w-2xl">
            {t.privacy} <Link href="/privacy">{t.privacyLink}</Link>
          </p>
        </div>
        <CloudLinkForm locale={locale} />
      </section>
    </div>
  );
}

/** Os dois planos lado a lado, aqui e na home. */
export function CloudPlans({ locale, startHref }: { locale: Locale; startHref: string }) {
  const t = CLOUD_COPY[locale].plans;
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      {[t.free, t.pro].map((plan) => (
        <div key={plan.name} className="flex flex-col rounded-2xl border border-line-strong bg-card p-6 sm:p-8">
          <h3 className="text-xl font-bold">{plan.name}</h3>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
            <span className="text-4xl font-extrabold">{plan.price}</span>
            {plan.per && <span className="text-muted">{plan.per}</span>}
          </p>
          <ul className="mt-6 grid gap-3">
            {plan.items.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-success" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-8">
            {"cta" in plan ? (
              <a href={startHref} data-cta="plans_free" className={buttonClasses("primary", "lg", "w-full")}>
                {plan.cta}
              </a>
            ) : (
              <p className="text-[15px] text-muted">{plan.note}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

const EXAMPLE: (Pick<CloudIssue, "cause" | "area" | "method" | "route" | "status" | "message" | "page" | "visitors"> & Partial<Pick<CloudIssue, "action" | "stack" | "code">> & { perDay: number[]; hoursAgo: number; fixed?: boolean })[] = [
  { cause: "rate_limit", area: "checkout", method: "POST", route: "/api/checkout", status: 429, message: "Too many requests", page: "/checkout", visitors: 31, action: 'clicked "Pay now"', perDay: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 19, 23], hoursAgo: 0.2 },
  { cause: "out_of_credits", area: "ai", method: "POST", route: "/api/chat", status: 429, message: "You exceeded your current quota, please check your plan and billing details.", page: "/chat", visitors: 12, action: 'clicked "Send"', code: "insufficient_quota", perDay: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 6, 11], hoursAgo: 1 },
  { cause: "js_crash", area: "page", method: "", route: "", status: 0, message: "TypeError: Cannot read properties of undefined (reading 'plan')", page: "/dashboard", visitors: 5, stack: "PlanCard /assets/index-Bq71LmZe.js:42:1187", perDay: [1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 0, 2, 0, 1], hoursAgo: 5 },
  { cause: "db_rule", area: "signup", method: "POST", route: "/rest/v1/profiles", status: 403, message: 'new row violates row-level security policy for table "profiles"', page: "/signup", visitors: 8, action: 'clicked "Create account"', code: "42501", perDay: [0, 0, 3, 5, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0], hoursAgo: 220, fixed: true },
];

/** O painel com problemas inventados (a faixa no topo diz isso). */
export function CloudExample({ locale, now }: { locale: Locale; now: number }) {
  const t = CLOUD_COPY[locale].dash;
  const issues: CloudIssue[] = EXAMPLE.map(({ perDay, hoursAgo, fixed, ...issue }, index) => ({
    action: "",
    stack: "",
    code: "",
    test: false,
    ...issue,
    id: String(index),
    count: perDay.reduce((a, b) => a + b, 0),
    firstSeen: new Date(now - (13 - perDay.findIndex((n) => n > 0)) * 86_400_000).toISOString(),
    lastSeen: new Date(now - hoursAgo * 3_600_000).toISOString(),
    resolvedAt: fixed ? new Date(now - 200 * 3_600_000).toISOString() : null,
    reopenedAt: null,
    days: Object.fromEntries(perDay.map((n, i) => [new Date(now - (13 - i) * 86_400_000).toISOString().slice(0, 10), n])),
  }));
  return (
    <div lang={HTML_LANG[locale]} className="container-page py-12 sm:py-16">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-accent-soft p-4 sm:px-6">
        <p className="font-semibold">{t.example}</p>
        <Link href={`${localePath(locale, CLOUD_PATH)}#subscribe`} data-cta="cloud_example_subscribe" className={buttonClasses("primary")}>
          {t.exampleCta}
        </Link>
      </div>
      <CloudDashboard
        app={{ id: "example", key: "", host: "example-app.com", url: "https://example-app.com", email: null, emailConfirmed: true, deletedAt: null, plan: "free", locale, status: "active", connectedAt: new Date(now).toISOString(), cancelAt: null, alertsOn: true, monthEvents: 0, webhookHost: null, projects: [] }}
        issues={issues}
        now={now}
        actions={null}
      />
    </div>
  );
}
