import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Security", description: `How ${SITE_NAME} keeps your agency's financial data separate and private.`, alternates: { canonical: "/security" } };

/** Every sentence has to match the code (next.config.ts, supabase/migrations, lib/server). */
export default function SecurityPage() {
  return (
    <LegalPage title="Security" updated="December 31, 2026">
      <p>Fees, salaries and margins are sensitive. This is how {SITE_NAME} keeps them yours.</p>

      <h2>Your data stays separate</h2>
      <ul>
        <li>The database itself checks the owner of every row on every read and write (row-level security). A request signed in as someone else gets nothing, even if the app had a bug.</li>
        <li>Records can&apos;t be linked across agencies: a project can only point to a client of the same agency.</li>
        <li>Without a signed-in account, the tables with agency data can&apos;t be read at all.</li>
      </ul>

      <h2>Your account</h2>
      <ul>
        <li>Passwords are stored only as one-way hashes by our sign-in provider, Supabase.</li>
        <li>You can clear your agency&apos;s data or delete your account yourself in Settings.</li>
        <li>Payments go through Stripe. Your card number never reaches our servers.</li>
      </ul>

      <h2>The site</h2>
      <ul>
        <li>HTTPS only, with HSTS, so browsers never connect without encryption.</li>
        <li>A Content Security Policy that only lets the browser load code from {SITE_NAME} and the few services in the privacy policy.</li>
        <li>The site can&apos;t be embedded in other sites (protection against clickjacking).</li>
        <li>Camera, microphone and location are turned off for every page.</li>
        <li>Server keys live only on the server, never in the code sent to your browser.</li>
        <li>No advertising or tracking cookies. What we collect is in the <Link href="/privacy">privacy policy</Link>.</li>
      </ul>

      <h2>Report a vulnerability</h2>
      <p>
        Email <a href={`mailto:${SUPPORT_EMAIL}?subject=Security`}>{SUPPORT_EMAIL}</a> with &quot;Security&quot; in the subject, the steps to reproduce it and its impact. We reply within 3 business days, fix confirmed issues as a priority and credit you
        if you want. Please don&apos;t access other people&apos;s data, run denial-of-service tests or publish the issue before it&apos;s fixed. Our contact is also in <a href="/.well-known/security.txt">/.well-known/security.txt</a>.
      </p>
    </LegalPage>
  );
}
