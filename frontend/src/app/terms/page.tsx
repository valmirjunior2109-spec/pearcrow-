import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import Link from "next/link";
import { CLOUD_FREE_DAYS, CLOUD_FREE_MONTH_LIMIT, CLOUD_FREE_PROJECTS, CLOUD_ISSUE_LIMIT, CLOUD_MONTH_LIMIT, CLOUD_PRO_DAYS } from "@/lib/cloud";
import { BILLING_PATH, FOUNDING_PLAN_ON_SALE, FOUNDING_TERMS, FOUNDING_TERMS_ANCHOR, PRO_PRICE } from "@/lib/founding";
import { SITE_NAME, SITE_URL, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of service", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="January 2, 2027">
      <p>By using {SITE_NAME} you agree to these terms.</p>
      <h2>The service</h2>
      <p>
        {SITE_NAME} helps you find what is breaking in applications built with AI coding tools. pearcrow.com offers an open-source script (free, under its MIT license), Pearcrow Cloud (which records the failures your visitors hit, with a free
        plan and a paid one), Pearcrow Check (a free app check) and Pearcrow Monitor (a free, automated daily check of public pages), described below.
      </p>
      <h2>Acceptable use</h2>
      <ul>
        <li>Don&apos;t submit false information or sign up other people without their permission.</li>
        <li>Don&apos;t try to bypass rate limits, disrupt the site or access systems you aren&apos;t authorized to use.</li>
        <li>Only run free app checks, and only turn on Pearcrow Monitor, for apps you own or have permission to test.</li>
      </ul>
      <h2 id="cloud">Pearcrow Cloud (free and Pro)</h2>
      <p>
        Pearcrow Cloud receives the failures that the Pearcrow script, installed by you with your key, sees in your visitors&apos; browsers, shows them in a dashboard and emails you when something new breaks. It is a best-effort
        service: it can miss failures, the causes it shows are guesses, and it doesn&apos;t guarantee that your app works.
      </p>
      <ul>
        <li>
          <strong>Free plan.</strong> {CLOUD_FREE_PROJECTS} project, up to {CLOUD_FREE_MONTH_LIMIT.toLocaleString("en-US")} failures a month and {CLOUD_FREE_DAYS} days of history, with no card. Without a confirmed email, the project is deleted {CLOUD_FREE_DAYS} days after you create it. We may limit, change or end the free plan, and
          we&apos;ll email you before ending it.
        </li>
        <li>
          <strong>Pro, price and billing.</strong> {PRO_PRICE} a month for all your projects, charged by Stripe when you subscribe and then monthly. There is no free trial: the free plan is how you try it. Subscriptions bought for one app before this update are now Pro, at the same price. The price you
          subscribe at stays the same while your subscription stays active.
        </li>
        <li>
          <strong>Pro limits.</strong> Up to {CLOUD_MONTH_LIMIT.toLocaleString("en-US")} failures a month, shared by your projects, and {CLOUD_PRO_DAYS} days of history. On both plans, up to {CLOUD_ISSUE_LIMIT} different problems per project. Past the monthly limit, new failures aren&apos;t saved until the next month. We never charge extra.
        </li>
        <li>
          <strong>Cancel anytime,</strong> in your dashboard or at <Link href={BILLING_PATH}>{SITE_URL.replace(/^https?:\/\//, "")}{BILLING_PATH}</Link>. It takes effect at the end of the current period. After that, your oldest project stays on the free plan and the others are paused. Your first payment is refundable on request within{" "}
          {FOUNDING_TERMS.refundDays} days of the charge.
        </li>
        <li>
          <strong>Your part.</strong> Install it only on apps you own or are allowed to change, and tell your visitors about it in your privacy policy where the law asks for it. You decide what your app puts in its error messages. Anyone who
          has your dashboard link can open the dashboard, so keep it private.
        </li>
      </ul>
      <h2>Free app check</h2>
      <p>
        The free app check opens the public pages of the URL you enter in an automated browser, where an AI agent clicks and fills in fields, and reports what it observes. Requests that would send or change data are stopped. It only signs in if you give it a test account, which must be yours to use, and it doesn&apos;t complete purchases or sign-ups, so it can&apos;t find every
        problem, and a clean report doesn&apos;t guarantee that your app works. Results are provided &ldquo;as is&rdquo;.
      </p>
      <p>
        It also looks for common security mistakes, as described on the <Link href="/security">security page</Link>, including a request for two well-known addresses (/.env and /.git/HEAD). By running a check you
        confirm that you own the app or are allowed to test it. This is not a security audit, and a report without security problems doesn&apos;t mean your app is secure.
      </p>
      <h2 id="full-report">Reports</h2>
      <p>
        Reports of the free app check are free in full. Until December 2026 we sold the full report as a one-time purchase. If you bought one, your payment stays refundable on request within{" "}
        {FOUNDING_TERMS.refundDays} days of the charge.
      </p>
      <h2 id="free-monitor">Pearcrow Monitor (free plan)</h2>
      <p>
        You can turn on Pearcrow Monitor for one app per email address, at no cost and with no card. It repeats the free app check on the public pages about once a day and emails you when a new problem shows up. It only
        starts after you confirm by email, and the link in the confirmation email and in every alert stops it. It is a best-effort service: we may limit, change or end the free plan, and we&apos;ll email you before ending it.
      </p>
      <h2 id={FOUNDING_TERMS_ANCHOR}>Pearcrow Monitor (paid subscription)</h2>
      {!FOUNDING_PLAN_ON_SALE && <p>The paid subscription isn&apos;t on sale to new customers right now. The terms below apply to subscriptions that already exist.</p>}
      <p>
        Pearcrow Monitor repeats the free app check on the same public pages about once a day and emails you when a new problem shows up compared with the previous run. It is fully automated and has the same limits as
        the free app check: public pages only, no login, and requests that would send or change data are stopped. It is a best-effort service, not a guarantee that your app works or that every problem is found.
      </p>
      <ul>
        <li>
          <strong>Price and billing.</strong> If you subscribe, you are charged the price shown on our site and in checkout on the day you subscribe, and then monthly. Stripe, our payment processor, handles the payment. One
          subscription covers up to 3 apps monitored with the same email.
        </li>
        <li>
          <strong>Turning it on.</strong> If you subscribe from a check report, the monitor for that app turns on after payment. To add another app, run the free check and turn on the monitor with the same email.
        </li>
        <li>
          <strong>Cancel anytime.</strong> Cancel yourself at <Link href={BILLING_PATH}>{SITE_URL.replace(/^https?:\/\//, "")}{BILLING_PATH}</Link>: we email you a secure link to the Stripe billing portal. Cancellation takes effect at the
          end of the current billing period, and your monitors stop when the subscription ends. Your first payment is refundable on request within {FOUNDING_TERMS.refundDays} days of the charge.
        </li>
        <li>
          <strong>Stopping alerts.</strong> Every alert email has a link to stop that monitor. Stopping a monitor doesn&apos;t cancel the subscription; cancel it at {BILLING_PATH}.
        </li>
        <li>
          <strong>Price lock.</strong> The monthly price you subscribe at stays the same for as long as your subscription stays active, including features added to the Monitor later (such as checks of flows
          behind a login and more frequent checks). We may change the price for new subscribers. If you cancel and subscribe again later, the price at that time applies.
        </li>
        <li>
          <strong>Earlier Founding Customers subscriptions and reservations.</strong> Subscriptions and reservations made under earlier models keep the terms in effect when they were made. If you reserved a spot (card
          stored, $0 charged), you are charged nothing before we email you at least {FOUNDING_TERMS.noticeDays} days before a first charge, and you can cancel before then at no cost.
        </li>
      </ul>
      <h2>Waitlist (closed)</h2>
      <p>
        The early-access waitlist closed in December 2026. We no longer add people to it or send emails to it. If you joined, we keep your entry as described in the privacy policy, and you can ask us to delete it
        at any time.
      </p>
      <h2>Discontinued accessibility scanner and its $49 reservation</h2>
      <p>
        {SITE_NAME} previously offered an accessibility scanner for online stores and a one-time $49 &ldquo;Founding plan&rdquo; reservation for it. That product has been discontinued and the reservation is no longer sold.
        Reservations already purchased remain governed by the terms in effect when they were bought. Questions about an existing reservation: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
      <h2>Limitation of liability</h2>
      <p>
        The service is provided &ldquo;as is&rdquo;. To the extent permitted by law, {SITE_NAME} is not liable for indirect or consequential damages, and our total liability is limited to the amount you paid us in the 12 months before the
        claim.
      </p>
      <h2>Changes and contact</h2>
      <p>
        We may update these terms and will post the new date above. Questions: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
