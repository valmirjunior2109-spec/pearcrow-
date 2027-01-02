import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { STILLWORKS_URL } from "@/lib/founding";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Security",
  description: `How ${SITE_NAME} keeps your app, your code and your data safe: what the Cloud script sends, what it never stores, and how to report a vulnerability.`,
  alternates: { canonical: "/security", languages: { "en-US": "/security", "pt-BR": "/pt/security", "x-default": "/security" } },
};

/**
 * A página de segurança: o que o Cloud recebe, o que a Pearcrow nunca pede, como o teste e as correções funcionam, e como reportar uma falha.
 * A versão em português é src/app/pt/security/page.tsx: mudou aqui, muda lá.
 * Cada frase tem que bater com o código (public/cloud.js, lib/server/cloud.ts, next.config.ts, lib/server/fix-agent.ts, lib/server/request.ts, /privacy).
 */
export default function SecurityPage() {
  return (
    <LegalPage title="Security" updated="January 2, 2027">
      <p>
        {SITE_NAME} runs inside your app, or opens it in a real browser. That only works if you can trust it, so we built it to ask for as little as possible. This page says
        what it can see, what it can&apos;t, and what to do if you find a problem.
      </p>

      <h2 id="cloud">Pearcrow Cloud: the script in your app</h2>
      <ul>
        <li>
          <strong>What it sends:</strong> only failures. For each one: the type of problem, the address without parameters, the status code, the error message and code, the page,
          where in the page&apos;s code it happened, the name of the last button or link clicked and how many times it happened. Add data-pearcrow-ignore to an element to leave its name out.
        </li>
        <li>
          <strong>What it never sends:</strong> what your visitors type, the data your app sends, cookies, recordings or pictures of the screen, and answers that worked. When a
          request fails, it reads the answer in the browser to find the error message.
        </li>
        <li>
          <strong>Cleaned twice:</strong> keys, tokens, emails, ids and long codes it recognizes are removed in the visitor&apos;s browser and again on our server. It works by
          patterns, so it can miss something: don&apos;t put personal data in error messages.
        </li>
        <li>
          <strong>Your visitors:</strong> no cookies and nothing stored in their browser. We don&apos;t store their IP address or browser: we turn them into a one-way code, different for
          each problem, that is deleted after 30 days.
        </li>
        <li>
          <strong>The key in the script is public.</strong> It can only send failures. It can&apos;t read your dashboard or anything else. Someone could use it to send false failures, so we
          limit how many we accept.
        </li>
        <li>
          <strong>Your dashboard:</strong> it opens with a private link, with no password. The browser you use keeps the key, so don&apos;t create or open a dashboard on a shared computer. When you confirm your email, the first link stops working and only the one in
          your email opens the dashboard. Anyone with that link can open it, so keep it to yourself. If it leaks, get a new one in
          the dashboard: the old links to all your projects stop working right away, and the new ones go only to your email.
        </li>
        <li>
          <strong>The database:</strong> only our server can read the Cloud tables. They don&apos;t accept requests from browsers.
        </li>
        <li>
          <strong>How long we keep it:</strong> failures are deleted 90 days after they were last seen on Pro, and 7 days after on the free plan. When Pro ends, we wait 30 days before the 7 days apply.
        </li>
        <li>
          <strong>Updates:</strong> the Cloud script comes from pearcrow.com and updates by itself, so fixes reach you without work. That means you trust us with that file, as with any
          hosted script. Its source code is <a href={STILLWORKS_URL}>open on GitHub</a>. The free script is pinned to one version, and the browser refuses it if the file changes.
        </li>
      </ul>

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

      <h2>What we don&apos;t have</h2>
      <p>
        {SITE_NAME} is a small company. We don&apos;t have a SOC 2 or ISO 27001 certificate, an outside audit or a paid bug bounty. If your company requires one of them, we&apos;re not the right
        choice yet.
      </p>

      <h2>If something goes wrong</h2>
      <p>If a security incident affects your data, we&apos;ll email you what happened, which data was involved and what to do.</p>

      <h2 id="report">Report a vulnerability</h2>
      <p>
        If you find a security problem, email <a href={`mailto:${SUPPORT_EMAIL}?subject=Security`}>{SUPPORT_EMAIL}</a> with &quot;Security&quot; in the subject, the steps to
        reproduce it and its impact. We reply within 3 business days, fix confirmed issues as a priority and credit you if you want. Please don&apos;t access other people&apos;s
        data, run denial-of-service tests or publish the issue before it&apos;s fixed. Our contact is also in{" "}
        <a href="/.well-known/security.txt">/.well-known/security.txt</a>.
      </p>
    </LegalPage>
  );
}
