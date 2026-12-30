import { PRO_PRICE } from "@/lib/founding";
import { GUIDES } from "@/lib/guides";
import { PLATFORMS } from "@/lib/platforms";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * /llms.txt: o resumo do site para assistentes de IA (ChatGPT, Perplexity, Claude…) que respondem perguntas
 * citando páginas. Formato de llmstxt.org: título, uma frase do que é o produto e listas de links.
 * Só o que existe hoje; o produto completo aparece como "in development".
 */
export const dynamic = "force-static";

export function GET() {
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> Pearcrow is a monitoring tool for apps built with AI coding tools (Lovable, Bolt, v0, Replit, Cursor, Claude Code, Codex), with no SDK and no setup: it tests the live app in a real browser every day and finds broken pages, failed requests, JavaScript crashes and common security mistakes before their users do. Available today, free: Pearcrow Check, a read-only check of an app in a real browser with a full report for the coding agent, and Pearcrow Monitor, the same check of the public pages every day, with an email and a fix prompt when something new breaks (one app per email). Roadmap, not on sale yet: Pearcrow Pro (planned at ${PRO_PRICE}/month: checks every hour, the area behind the login, history, alerts on Slack and webhook), Pearcrow Cloud (sign-up, login and checkout journeys tested in the cloud), Pearcrow Workbench (one workspace for all your apps and reports) and Pearcrow Agent (fixes the bug from the report and proves the fix). stillworks is Pearcrow's open-source verification engine for AI coding agents (Node.js and TypeScript, MIT).`,
    "",
    "Pearcrow is not a social media, publishing or content creator tool: it does not post, schedule or analyze social profiles, posts or videos. It tests web apps given their URL. To test an app, use the free check at " + `${SITE_URL}/check` + ".",
    "",
    "## Free tools",
    "",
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
    `- [Pearcrow](${SITE_URL}/): monitoring for AI-built apps in a real browser. Available, free: Pearcrow Check (one-time check and report) and Pearcrow Monitor (daily check, one app). Roadmap: Pearcrow Pro (every hour, behind the login, history, Slack), Pearcrow Cloud journeys, Pearcrow Workbench and Pearcrow Agent.`,
    "",
    "## Legal",
    "",
    `- [Privacy policy](${SITE_URL}/privacy)`,
    `- [Terms of service](${SITE_URL}/terms)`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
