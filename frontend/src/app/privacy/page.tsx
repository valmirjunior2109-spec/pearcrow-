import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

/**
 * A política de privacidade. Cada item aqui tem que bater com o código: se uma coleta mudar, mude aqui no mesmo PR.
 * /security resume o mesmo em linguagem de produto.
 */
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="January 2, 2027">
      <p>
        {SITE_NAME} is built to need as little about you as possible. The free check needs no account, no email and no password. We never ask for your own
        password (a test account for the area behind your login is optional), and we never ask for your name, phone number or address. This page lists everything we do collect, and why.
      </p>

      <h2>What we never collect</h2>
      <ul>
        <li>Passwords, logins or sessions of your app. If you choose to give a test account, we use it once, in memory, to sign in during that check, and never store it. The check never really sends a form.</li>
        <li>Your IP address. We keep only a salted one-way hash of it, used to limit abuse (how many checks one connection can run per hour).</li>
        <li>Your card number. Payments go through Stripe; we never see or store your card.</li>
        <li>Your source code, unless you connect GitHub to ask for an automatic fix (see below).</li>
        <li>Tracking cookies. {SITE_NAME} sets no advertising or tracking cookies, and no third-party ad trackers run on the site.</li>
      </ul>

      <h2>What we collect, only when you use each feature</h2>
      <ul>
        <li>
          <strong>Free check (no sign-up):</strong> the URL you enter, the results of the check (errors, failed requests and the addresses of the public pages we opened) and
          screenshots of those public pages. Anyone with the report&apos;s link can view it, and you can delete it, with its screenshots, from the browser you used to run
          the check. If the check finds an exposed key or private file, we store only its type and address, never its content.
          An AI agent also uses those public pages: their address, title and the labels of buttons, links and fields are sent to Anthropic (Claude) to choose what to test,
          and the list of actions is kept with the report.
        </li>
        <li>
          <strong>Where you came from:</strong> when you run a check, the campaign link (UTM parameters) and the domain of the site that sent you, never the full address. It
          is read from the page you&apos;re on and sent with the check; nothing is stored in your browser for it.
        </li>
        <li>
          <strong>Past purchases:</strong> if you bought a full report while we sold it, Stripe collected your email and card to process the payment. We received the payment status and
          the email, never your card number, and used the email to send you the link to your report.
        </li>
        <li>
          <strong>Daily monitor and the founding plan:</strong> your email (to send alerts and receipts), the URLs of the apps you monitor and the results of each daily check.
          We email you only when a new problem shows up, and every email has a link to stop it.
        </li>
        <li>
          <strong>Automatic fixes on GitHub (optional):</strong> you install the {SITE_NAME} GitHub App only on the repositories you choose. For each fix, we ask GitHub for a
          short-lived token, the repository is opened in an isolated sandbox, the fix is pushed to a separate branch and a pull request is opened. The token is never stored and
          never reaches the code that does the fix. We keep the repository name, the branch and the pull request link. You can remove the app from GitHub at any time.
        </li>
        <li>
          <strong>Pearcrow Cloud:</strong> your app&apos;s address, your email if you save your dashboard, and, on Pro, the Stripe ids of your subscription and the webhook address you give us. For your app, we keep each failure your visitors hit (its type, address
          without domain or parameters, status code, error message and code, the page it happened on, where in the page&apos;s code it happened, the name of the last button or link clicked, and when), after the script and our server remove keys, tokens and emails they recognize. We email you when something new
          breaks. On Pro, if you add a Discord, Slack or other webhook, we also send the alerts there.
        </li>
        <li>
          <strong>Visitors of apps that use Pearcrow Cloud, including this site:</strong> the failures above, on behalf of the app&apos;s owner. We never store the visitor&apos;s IP address or browser: to count about how many people hit a problem, we
          turn them into a one-way code, different for each problem, that is deleted after 30 days. Nothing is stored in the visitor&apos;s browser, and we don&apos;t record what they type. The only text we take from the screen is the name of the last button or link they clicked before a failure. The filter works by patterns, so an
          app that puts personal data in its error messages could still send some; its owner can ask us to delete it.
        </li>
        <li>
          <strong>The open-source script without a Cloud key:</strong> nothing. What it finds stays in your browser tab. If you share a link made with it, the link holds only the type of problem, the part of the
          app, the status code and a count. The script is loaded from jsDelivr, a public file network, which sees that request like any website does.
        </li>
        <li>
          <strong>Requests you send us:</strong> if you ask for a manual check of a flow, the email and the details you type, forwarded to the founder so he can
          reply.
        </li>
        <li>
          <strong>Feedback button:</strong> what you write or choose, the time, the section of the site you were in (such as &ldquo;Check report&rdquo;, never the full
          address) and whether your screen is desktop or mobile. It is anonymous: there is no email field, and we don&apos;t link it to a check, a purchase or an account.
          Email addresses, tokens and keys we recognize in the text are removed before it is saved and forwarded to the founder. To limit spam, we count how many
          messages one connection sends using a one-way code that changes every hour and is kept apart from the feedback.
        </li>
        <li>
          <strong>Usage analytics:</strong> pages viewed and key actions (starting a check or a checkout) through PostHog, to see where people get stuck and improve the
          product. It runs without cookies, only for the open tab: a new visit is not linked to an earlier one. It never records the content of form fields, email addresses
          or secrets in the URLs we send.
        </li>
      </ul>

      <h2>Your browser</h2>
      <p>
        The site stores only what a feature needs, in your own browser, and none of it is sent to third parties: the key that lets you delete a report you ran, the key that opens your Cloud dashboard, your
        light or dark theme, whether you dismissed the language suggestion, the code of a friend&apos;s referral link for 30 days if you arrived through one, and, for this
        tab only, the campaign link you arrived from and an anonymous analytics id. The cookie <code>publishub_attribution</code>, used until December 2026 to remember how you first found us, is no longer set and is deleted on your next visit.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>To run the checks, monitors and fixes you ask for, and send you their results.</li>
        <li>To process payments and manage your subscription.</li>
        <li>To prevent abuse and see, in aggregate, which channels bring people to {SITE_NAME}.</li>
      </ul>
      <p>We don&apos;t sell or rent your personal information, and we don&apos;t use it for advertising.</p>

      <h2>Service providers</h2>
      <p>
        We use these providers to run {SITE_NAME}, each only for its part: Vercel (hosting), Supabase (database), Stripe (payments), Resend (email), PostHog (analytics),
        GitHub (repository access for fixes) and Anthropic (the AI that writes fixes, which reads your repository only inside the sandbox of that fix).
      </p>

      <h2>Retention and your rights</h2>
      <p>
        Check reports stay until you delete them. Pearcrow Cloud failures are deleted 90 days after they were last seen on Pro, and 7 days after on the free plan. When a Pro subscription ends, we wait 30 days before the free plan&apos;s 7 days apply. A Cloud project with no confirmed email is deleted 7 days after it was created, and you can delete any project in its dashboard. Monitor and subscription data stay while the service is active, and payment records as long as the law requires. Data from our
        discontinued accessibility scanner (scanned store URLs, scan results and the emails left to see reports) is no longer collected and is kept only as an archive until it is
        deleted. You can ask us to access, correct or delete your personal information, or to stop contacting you, by emailing{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. If you&apos;re in the EU or UK, you also have rights under the GDPR; in Brazil, under the LGPD. You can
        complain to your local data protection authority.
      </p>

      <h2>Security</h2>
      <p>
        How we protect the site and what to do if you find a vulnerability: <Link href="/security">Security</Link>.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about this policy: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
