import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy", description: `What ${SITE_NAME} collects, why, and how to delete it.`, alternates: { canonical: "/privacy" } };

/** Every item here has to match the code: when a collection changes, change it here in the same PR. */
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="December 31, 2026">
      <p>
        {SITE_NAME} helps agencies see the profit of each client and project. To do that it stores the business data you type in. We use that data to run the product for you and for nothing else.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your name, email and password. Our database provider stores the password only as a one-way hash, and we never see it.
        </li>
        <li>
          <strong>Your agency&apos;s data:</strong> what you enter about clients (including a contact name, email and notes, if you add them), projects, fees, contracts, team members and what an hour of theirs costs, hours, revenue and costs.
        </li>
        <li>
          <strong>Your plan:</strong> Stripe collects your card and billing details. We send Stripe your email and keep only its customer code, the state of your plan and its dates, never the card number.
        </li>
        <li>
          <strong>Feedback button:</strong> what you write or choose, the time, the section you were in (such as &ldquo;The app&rdquo;, never the full address) and whether your screen is desktop or mobile. It isn&apos;t linked to your account.
          Email addresses, tokens and keys we recognize in the text are removed before it is saved and emailed to us. To limit spam, we count the messages from one connection with a one-way code that changes every hour and is kept apart from the feedback.
        </li>
        <li>
          <strong>Usage analytics:</strong> pages viewed and key actions (starting a checkout, creating an agency or a project, logging time) through PostHog. It runs without cookies, only for the open tab, and never receives names, amounts or what you type in a form.
        </li>
      </ul>

      <h2>People you add</h2>
      <p>
        If you enter data about your team or your clients&apos; contacts, you decide what goes in and are responsible for having the right to do it. We only process it to provide the product to you. Enter as little as you need: a first name or a
        role is enough for a team member.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>To calculate and show your margins, and to send the weekly email if you leave it on.</li>
        <li>To charge your plan and send emails your account needs, such as confirming your address or resetting your password.</li>
        <li>To see, in total numbers, how many agencies use {SITE_NAME} and which features they use.</li>
      </ul>
      <p>We don&apos;t sell or rent your data, and we don&apos;t use it for advertising.</p>

      <h2>Your browser</h2>
      <p>The site keeps your sign-in session, your light or dark theme and, for the open tab only, an anonymous analytics id in your browser&apos;s storage. There are no advertising or tracking cookies.</p>

      <h2>Service providers</h2>
      <p>Each one only for its part: Vercel (hosting), Supabase (database and sign-in), Stripe (payments), Resend (email) and PostHog (analytics).</p>

      <h2>Retention and deletion</h2>
      <p>
        Your data stays while you have an account. In Settings you can clear the agency&apos;s data or delete the account, which cancels your plan and removes the agency and everything in it right away. Copies in database backups disappear as the backups expire, and Stripe keeps payment records as long as the law requires. If you cancel your plan, your data stays until you delete it.
      </p>
      <p>
        Until December 2026, {SITE_NAME} offered other products: checks of web apps, a waitlist and an accessibility scanner. We no longer collect data for them. What they stored (checked addresses, results and emails people left) is kept only as
        an archive until it is deleted, and you can ask us to delete yours now.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to access, correct, export or delete your personal information by emailing <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. If you&apos;re in the EU or UK, you also have rights under the GDPR; in Brazil, under the
        LGPD. You can complain to your local data protection authority.
      </p>

      <h2>Security</h2>
      <p>
        How we protect your data and how to report a vulnerability: <Link href="/security">Security</Link>.
      </p>
    </LegalPage>
  );
}
