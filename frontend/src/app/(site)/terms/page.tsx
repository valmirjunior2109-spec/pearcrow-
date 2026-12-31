import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { PRICE_USD, TRIAL_DAYS } from "@/lib/billing";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of service", description: `The terms for using ${SITE_NAME}.`, alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="December 31, 2026">
      <p>By creating an account or using {SITE_NAME} you agree to these terms.</p>

      <h2>The service</h2>
      <p>
        {SITE_NAME} calculates the profit and margin of an agency&apos;s clients and projects from the fees, hours and costs you enter, and warns you when a margin is low. The results are only as good as what you enter. They are management
        information, not accounting, tax or legal advice.
      </p>

      <h2>Trial, price and cancellation</h2>
      <ul>
        <li>
          {SITE_NAME} costs US${PRICE_USD} per month. New accounts start with a {TRIAL_DAYS}-day free trial that needs a card. There is one trial per customer.
        </li>
        <li>
          <strong>The plan renews by itself.</strong> When the trial ends, the card is charged US${PRICE_USD}, and then every month until you cancel. Stripe, our payment processor, handles the payment. Taxes may apply where the law requires them.
        </li>
        <li>
          <strong>Cancel anytime</strong> in Settings, under Manage billing. During the trial you pay nothing. After that, you keep access until the end of the month you paid for, and we don&apos;t refund part of a month unless the law requires it.
        </li>
        <li>If a payment fails, Stripe tries again and we may pause access until it goes through.</li>
        <li>We&apos;ll email you at least 30 days before a price change applies to you.</li>
        <li>Without a plan you can&apos;t use the app, but you can still export or delete your data.</li>
      </ul>

      <h2>Your account and data</h2>
      <ul>
        <li>You need to be able to enter a contract and to give a working email. Keep your password to yourself.</li>
        <li>Your data is yours. You let us store and process it only to run the service, as the <Link href="/privacy">privacy policy</Link> describes.</li>
        <li>You need the right to enter what you enter, including data about your team and clients.</li>
        <li>You can delete your account in Settings at any time. That also cancels your plan right away.</li>
      </ul>

      <h2>Acceptable use</h2>
      <ul>
        <li>Don&apos;t break the law with it or use it to harm others.</li>
        <li>Don&apos;t try to reach other people&apos;s data, get around limits or disrupt the service.</li>
      </ul>
      <p>We may suspend an account that does.</p>

      <h2>Earlier products</h2>
      <p>
        The app checks, the daily monitor and the accessibility scanner previously offered at this address are discontinued. Purchases and reservations made for them stay governed by the terms in effect when they were made. Questions about one:{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        The service is provided &ldquo;as is&rdquo;. To the extent permitted by law, {SITE_NAME} is not liable for indirect or consequential damages, and our total liability is limited to the amount you paid us in the 12 months before the claim.
      </p>

      <h2>Changes and contact</h2>
      <p>
        We may update these terms and will post the new date above. Questions: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
