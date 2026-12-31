import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, CalendarClock, FolderKanban, Receipt, Users, Wallet } from "lucide-react";
import { FaqList, type FaqItem } from "@/components/FaqList";
import { ClientRanking } from "@/components/site/ClientRanking";
import { buttonClasses } from "@/components/ui/Button";
import { PRICE_LABEL, PRICE_USD, TRIAL_DAYS } from "@/lib/billing";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME}: ${SITE_TAGLINE}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

const STEPS = [
  { title: "Add your clients and fees", text: "Monthly retainers, fixed-fee projects and hourly work. Set what an hour of each person costs you." },
  { title: "Log hours and costs", text: "Who worked on what, plus freelancers, tools and any other spend. Put costs on a project, a client or your overhead." },
  { title: "See who pays off", text: "Every client and project gets a profit and a margin, compared with the target you choose." },
];

const FEATURES = [
  { Icon: Wallet, title: "One dashboard for profit", text: "Revenue, costs, profit and margin for the period you pick, with the months before it side by side." },
  { Icon: Users, title: "Margins by client", text: "All the work you do for a client added up, so a good project can't hide a bad account." },
  { Icon: FolderKanban, title: "Margins by project", text: "Fixed fees show the best margin still possible and how much of the hour budget is gone." },
  { Icon: CalendarClock, title: "Retainers under watch", text: "Hours used against hours sold this month, and the contracts coming up for renewal." },
  { Icon: Receipt, title: "Costs where they belong", text: "One-off or monthly, on a project, on a client or shared by the whole agency." },
  { Icon: BellRing, title: "Low-margin alerts", text: "See what slipped below your limit in the app, and get a Monday email when something needs attention." },
];

const FAQ: FaqItem[] = [
  {
    q: "How is the margin calculated?",
    a: "Revenue minus the cost of the hours logged minus direct costs, divided by revenue. Retainers count day by day, fixed fees are spread evenly from start to end, and hourly work counts the billable hours. Overhead is taken off the agency's total, not off each client.",
  },
  {
    q: "How does the free trial work?",
    a: `You add a card and use everything for ${TRIAL_DAYS} days. On the day the trial ends, the card is charged $${PRICE_USD}, and then every month. Cancel in Settings, in a couple of clicks, and it stops. If you cancel during the trial, you pay nothing.`,
  },
  { q: "Do I need a time tracker?", a: "No. You log hours in Pearcrow, one entry at a time. Each entry can cover a whole week of someone's work on a project, so a few minutes on Friday is enough." },
  { q: "Does it connect to my accounting or time tracking tools?", a: "Not yet. Today you enter fees, hours and costs by hand. Use the Feedback button to tell us which tool you'd want first." },
  { q: "Can my team see everyone's cost?", a: "Only the person who signs in sees the data. Each agency has one login for now, so what people cost stays with you." },
  { q: "What if a fee or someone's cost changes?", a: "Set the new value and the date a retainer fee starts. Past months keep the numbers they had, so your history doesn't shift." },
  {
    q: "Is my data private?",
    a: (
      <>
        Yes. The database only returns rows to the account that owns them, and we don&apos;t sell your data. You can delete everything from Settings. More on the <Link href="/security">security page</Link>.
      </>
    ),
  },
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: String(PRICE_USD), priceCurrency: "USD" },
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />

      <section className="container-page grid items-center gap-10 pb-20 pt-12 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div>
          <h1 className="text-balance text-[40px] font-extrabold leading-[1.06] tracking-tight sm:text-[56px]">Know which clients actually make your agency money.</h1>
          <p className="mt-6 max-w-[52ch] text-lg text-muted sm:text-xl">
            Your biggest client can be the one that leaves you the least. {SITE_NAME} puts fees, hours and costs together and shows the real margin of every client and project.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/sign-up" className={buttonClasses("primary", "lg")}>
              Start free trial
            </Link>
            <span className="text-[15px] text-muted">{TRIAL_DAYS} days free, then {PRICE_LABEL}. Cancel anytime.</span>
          </div>
        </div>
        <ClientRanking />
      </section>

      <section id="how-it-works" className="scroll-mt-24 border-y border-line bg-surface py-16 sm:py-20">
        <div className="container-page">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">From fees to real profit in three steps</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-action font-bold text-on-action">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-xl font-semibold">{step.title}</h3>
                <p className="mt-2 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page grid gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">The fee looks great until you count the hours</h2>
          <p className="mt-4 text-lg text-muted">
            Extra revision rounds, quick calls and a freelancer here and there never show up on the invoice. They show up in the margin. Here is the biggest client in the sample above, line by line.
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5 sm:p-7">
          <h3 className="font-semibold">
            Northwind Outdoors, last month <span className="ml-1 font-normal text-muted">Sample data</span>
          </h3>
          <dl className="mt-4 divide-y divide-line tabular-nums">
            {[
              ["Retainer fee", "$9,500"],
              ["Team time, 142 hours", "−$7,420"],
              ["Freelancers and tools", "−$640"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 py-3 text-lg font-semibold">
              <dt>What you keep</dt>
              <dd>$1,440 (15.2%)</dd>
            </div>
          </dl>
          <p className="mt-3 text-[15px] text-muted">For a 50% margin, the same work would need a fee of $16,120, or $3,310 less in costs.</p>
        </div>
      </section>

      <section id="features" className="container-page scroll-mt-24 pb-20">
        <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">What you get</h2>
        <ul className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ Icon, title, text }) => (
            <li key={title} className="border-t border-line-strong pt-5">
              <h3 className="flex items-center gap-2.5 text-lg font-semibold">
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-accent" />
                {title}
              </h3>
              <p className="mt-2 text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="pricing" className="scroll-mt-24">
        <div className="container-page">
          <div className="zone-green rounded-3xl px-6 py-12 sm:px-12 sm:py-14 lg:flex lg:items-center lg:justify-between lg:gap-12">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold sm:text-4xl">One plan, ${PRICE_USD} a month</h2>
              <p className="mt-4 text-lg">
                Every feature, with no limit on clients, projects or hours. Try it free for {TRIAL_DAYS} days: you add a card to start and pay nothing until the trial ends. Cancel before then and you won&apos;t be charged.
              </p>
            </div>
            <Link href="/sign-up" className={buttonClasses("primary", "lg", "mt-8 shrink-0 lg:mt-0")}>
              Start free trial
            </Link>
          </div>
        </div>
      </section>

      <section id="faq" className="container-page scroll-mt-24 pt-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-3xl font-bold sm:text-4xl">Questions</h2>
          <FaqList items={FAQ} />
        </div>
      </section>
    </>
  );
}
