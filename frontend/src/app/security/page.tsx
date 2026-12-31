import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Security",
  description: `How ${SITE_NAME} keeps your app, your code and your data safe: read-only checks, no passwords, no tracking cookies, short-lived GitHub tokens.`,
  alternates: { canonical: "/security" },
};

/**
 * A página de segurança: o que a Pearcrow nunca pede, como o teste e as correções funcionam, e como reportar uma falha.
 * Cada frase tem que bater com o código (next.config.ts, lib/server/fix-agent.ts, lib/server/request.ts, /privacy).
 */
export default function SecurityPage() {
  return (
    <LegalPage title="Security" updated="December 21, 2026">
      <p>
        {SITE_NAME} tests apps in a real browser and can fix them on GitHub. That only works if you can trust it with your app and your code, so we built it to ask for as
        little as possible and to keep the rest locked down.
      </p>

      <h2>What we never ask for</h2>
      <ul>
        <li>No account and no email to run a check.</li>
        <li>No API key of your app, and never your own password. If you want the area behind the login tested, you can give us a test account.</li>
        <li>No SDK, script or tracking code to install in your app for the check. The open-source script and Pearcrow Cloud are separate and optional.</li>
        <li>No access to your code for the check. Only if you ask for an automatic fix, and only to the repositories you choose.</li>
        <li>No card details on our servers: payments go through Stripe.</li>
      </ul>

      <h2>The check changes nothing in your app</h2>
      <ul>
        <li>It opens your public pages like a visitor, on desktop and phone, and records errors and failed requests.</li>
        <li>
          An AI agent then uses those pages: it clicks, opens menus and fills in fields with made-up values. After each action, any request that would send or change data is
          stopped before it leaves the browser. It skips log out, delete and cancel.
        </li>
        <li>
          If you give a test account, the agent signs in once, only on your own app&apos;s page and over HTTPS. The email and password live in memory during that check: we never
          store them, log them, send them to the AI or show them in the report. The names of the screens and buttons inside do appear in the report.
        </li>
        <li>
          To choose what to try, the page address, title and the labels of its buttons, links and fields are sent to Anthropic&apos;s Claude. Screenshots and what you type into your app are not.
        </li>
        <li>It won&apos;t check local addresses (localhost) or private networks, so it can&apos;t be used to reach systems that aren&apos;t public.</li>
        <li>Each check runs in a fresh browser that is thrown away at the end.</li>
        <li>Reports have long, random links. You can delete a report and its screenshots from the browser that ran it.</li>
      </ul>

      <h2>What the security part of the check does</h2>
      <ul>
        <li>It reads the HTML and scripts your app already sends to every visitor, looking for secret keys. We keep the type of key and the file, never the key.</li>
        <li>It asks for two well-known addresses, /.env and /.git/HEAD, to see if they were left public. We read the start of the response, and never store it.</li>
        <li>It repeats up to three read requests your page already made, as if from another website, to see if your API trusts anyone.</li>
        <li>It looks at the page&apos;s security headers and cookies, and at whether source maps are public.</li>
        <li>It never uses a key it finds, never tries passwords and never sends attacks. It finds common mistakes; it isn&apos;t a full security audit.</li>
        <li>Only check apps you own or are allowed to test.</li>
      </ul>

      <h2>Automatic fixes on GitHub</h2>
      <ul>
        <li>You install the {SITE_NAME} GitHub App only on the repositories you pick, and you can remove it from GitHub at any time.</li>
        <li>For each fix we ask GitHub for a short-lived token. It is never stored and never reaches the code that writes the fix: it is added on the way out to GitHub.</li>
        <li>The fix runs in an isolated sandbox that exists only for that fix.</li>
        <li>Changes go to a separate branch and a pull request, never straight to your main branch and never with a force-push.</li>
        <li>
          {SITE_NAME} merges only when your repository&apos;s checks pass. With no automated checks, a failed check, a conflict or a required review, the pull request stays open
          for you.
        </li>
        <li>Fixes that touch security are never merged by {SITE_NAME}. You review and merge them.</li>
        <li>
          The app asks GitHub for: contents and pull requests (read and write), checks and commit statuses (read) and metadata (read). Nothing else.
        </li>
      </ul>

      <h2>Your data</h2>
      <ul>
        <li>We store a salted one-way hash of your IP address, never the address itself, only to limit abuse.</li>
        <li>No advertising or tracking cookies, and no ad trackers.</li>
        <li>We don&apos;t sell or rent your data. The full list of what we collect, and why, is in the <Link href="/privacy">privacy policy</Link>.</li>
      </ul>

      <h2>The site itself</h2>
      <ul>
        <li>HTTPS only, with HSTS, so browsers never connect without encryption.</li>
        <li>A Content Security Policy that only lets the browser load code from {SITE_NAME} and the few services listed in the privacy policy.</li>
        <li>The site can&apos;t be embedded in other sites (protection against clickjacking).</li>
        <li>Camera, microphone, location and other browser features are turned off for every page.</li>
        <li>Secrets live only on the server, never in the code sent to your browser.</li>
      </ul>

      <h2>Report a vulnerability</h2>
      <p>
        If you find a security problem, email <a href={`mailto:${SUPPORT_EMAIL}?subject=Security`}>{SUPPORT_EMAIL}</a> with &quot;Security&quot; in the subject, the steps to
        reproduce it and its impact. We reply within 3 business days, fix confirmed issues as a priority and credit you if you want. Please don&apos;t access other people&apos;s
        data, run denial-of-service tests or publish the issue before it&apos;s fixed. Our contact is also in{" "}
        <a href="/.well-known/security.txt">/.well-known/security.txt</a>.
      </p>
    </LegalPage>
  );
}
