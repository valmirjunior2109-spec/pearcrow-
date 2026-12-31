import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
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

      <h2>Early access</h2>
      <p>
        {SITE_NAME} is free during early access and needs no card. Features may change. If we introduce paid plans, we&apos;ll email you before they affect you, and you won&apos;t be charged unless you choose a plan.
      </p>

      <h2>Your account and data</h2>
      <ul>
        <li>You need to be able to enter a contract and to give a working email. Keep your password to yourself.</li>
        <li>Your data is yours. You let us store and process it only to run the service, as the <Link href="/privacy">privacy policy</Link> describes.</li>
        <li>You need the right to enter what you enter, including data about your team and clients.</li>
        <li>You can delete your account in Settings at any time.</li>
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
