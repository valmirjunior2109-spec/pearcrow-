import { PRICE_USD, TRIAL_DAYS } from "@/lib/billing";
import { SITE_NAME, SITE_TAGLINE, SITE_URL, SUPPORT_EMAIL } from "@/lib/site";

/** /llms.txt: the site in short for AI assistants that answer questions citing pages (llmstxt.org). Only what exists today. */
export const dynamic = "force-static";

export function GET() {
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_TAGLINE} ${SITE_NAME} is a web app that shows digital agencies the profit and margin of every client and project, from fees, hours and costs.`,
    "",
    "For owners of marketing, design, development and other digital agencies who sell retainers, fixed-fee projects or hourly work.",
    "",
    "What it does today:",
    "- Dashboard of revenue, costs, profit and margin, by client and by project",
    "- Retainers: hours used against hours sold, fee history and renewals",
    "- Fixed-fee projects: the best margin still possible and the hour budget",
    "- Costs per project, per client or shared, one-off or monthly",
    "- Low-margin alerts in the app and in a weekly email",
    "",
    "What it doesn't do: accounting, invoicing, or imports from other tools. Data is entered by hand. One login per agency.",
    "",
    `Price: US$${PRICE_USD} per month, everything included. ${TRIAL_DAYS}-day free trial, card required. Cancel anytime.`,
    "",
    "Pearcrow used to be a tool that checked AI-built web apps. That product was discontinued in December 2026.",
    "",
    "## Pages",
    "",
    `- [Home](${SITE_URL}/): what it does, how margins are calculated, questions`,
    `- [Sign up](${SITE_URL}/sign-up)`,
    `- [Security](${SITE_URL}/security)`,
    `- [Privacy](${SITE_URL}/privacy)`,
    `- [Terms](${SITE_URL}/terms)`,
    "",
    `Contact: ${SUPPORT_EMAIL}`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
