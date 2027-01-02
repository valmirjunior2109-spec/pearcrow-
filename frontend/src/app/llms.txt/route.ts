import { PRO_PRICE } from "@/lib/founding";
import { GUIDES } from "@/lib/guides";
import { PLATFORMS } from "@/lib/platforms";
import { PROBE_URL } from "@/lib/probe";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * /llms.txt: o resumo do site para assistentes de IA (ChatGPT, Perplexity, Claude…) que respondem perguntas
 * citando páginas. Formato de llmstxt.org: título, uma frase do que é o produto e listas de links.
 * Só o que existe hoje.
 */
export const dynamic = "force-static";

export function GET() {
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> Pearcrow finds where apps built with AI coding tools (Lovable, Bolt, v0, Replit, Cursor, Claude Code, Codex) are breaking in production. Its core is an open-source (MIT) script: paste one line, open the live app with ?pearcrow in the address, and a panel lists failed requests (rate limits, exhausted API credits, rejected API keys, refused payments, server errors), JavaScript crashes, missing files and text nobody can see, each with a likely cause and a report for the coding agent. No account, nothing is sent anywhere, and normal visitors see nothing. It only sees the browser tab it runs in. Also free: Pearcrow Check, a read-only check of an app's public pages by URL, and Pearcrow Monitor, the same check every day for one app per email. Pearcrow Cloud is the same script with a key: failures from all visitors, grouped, with the last click, the request, the answer and a fix prompt for the coding agent. Cloud is free for one project (2,000 failures a month, 7 days of history, no card), and Pro is ${PRO_PRICE}/month for unlimited projects, 90 days of history and instant alerts by email, Discord, Slack or webhook.`,
    "",
    "Pearcrow is not a social media, publishing or content creator tool: it does not post, schedule or analyze social profiles, posts or videos. It finds errors in web apps. To test an app by URL, use the free check at " + `${SITE_URL}/check` + ".",
    "",
    "## Free tools",
    "",
    `- [Pearcrow script](${PROBE_URL}): the open-source script for live apps: install line, what it catches, what it can't see and privacy.`,
    `- [Pearcrow Check](${SITE_URL}/check): free. Paste a public URL; Pearcrow opens it in a real browser (desktop and phone), visits key pages, an AI agent clicks buttons and fills in fields on the public screens, and it reports JavaScript crashes, failed requests, broken links, "not found" pages, mobile layout, load time, link previews, HTTPS and common security mistakes (exposed secret keys, public .env or .git, permissive CORS, unprotected session cookies, missing security headers, public source maps). Not a full security audit. Free, no sign-up, email optional, nothing is sent or changed in the app (signs in only with a test account the user provides, which is never stored; never really submits a form). The full report is free: every problem with evidence, steps to reproduce and the prompt for the coding agent, plus re-checks. From the report, the user can turn on Pearcrow Monitor, the daily check, free for one app.`,
    `- [Example report](${SITE_URL}/check/example): a report from a real check of a demo app with bugs on purpose, with the evidence and the prompt for the coding agent.`,
    ...PLATFORMS.map((p) => `- [Free ${p.name} app checker](${SITE_URL}/app-checker/${p.slug}): the same free check, for apps built with ${p.name}.`),
    "- [stillworks](https://github.com/valmirjunior2109-spec/stillworks): the open-source (MIT) verification loop for AI coding agents, for Node.js and TypeScript projects. `npx stillworks dev` finds the running dev server (Next.js, Vite, Nuxt, Astro, SvelteKit, Remix, Express and more), runs the app's user journeys (`journeys/*.journey.ts`, plain Playwright steps) in a real browser on every file change, and writes a report the coding agent can fix. `npx stillworks mcp` is an MCP server for Claude Code, Cursor and other clients: the agent saves a journey for each flow it builds (`save_journey`) and runs them (`run_journeys`). `npx stillworks check <url>` checks any app with zero setup. Also a Claude Code hook and a GitHub Action.",
    "",
    "## Guides",
    "",
    ...GUIDES.map((g) => `- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.description}`),
    "",
    "## Product",
    "",
    `- [Pearcrow](${SITE_URL}/): the open-source script, how to install it, and the plans.`,
    `- [Pearcrow Cloud](${SITE_URL}/cloud): free for one project; Pro is ${PRO_PRICE}/month for all projects. The same script with a key: failures from every visitor, history, about how many visitors were affected, likely cause, a fix prompt to copy and alerts.`,
    `- [Example dashboard](${SITE_URL}/cloud/example): Pearcrow Cloud with made-up problems.`,
    "",
    "## Legal",
    "",
    `- [Privacy policy](${SITE_URL}/privacy)`,
    `- [Terms of service](${SITE_URL}/terms)`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
