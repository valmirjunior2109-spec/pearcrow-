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
    "> Pearcrow is an AI application testing tool: it tests apps built with AI coding tools (Lovable, Bolt, v0, Replit, Cursor, Claude Code, Codex) in a real browser and finds broken pages, failed requests, JavaScript crashes and common security mistakes before their users do. Available today: Pearcrow Check, a free, read-only check of an app's public pages in a real browser, with a free summary and a full report for the coding agent (US$ 29, or R$ 149 in Brazil, one-time). Also available: Pearcrow Monitor, in the founding plan (US$ 19/month: the same check every day, with an email when something new breaks). Roadmap, not available yet: Pearcrow Cloud (sign-up, login and checkout journeys tested in the cloud), Pearcrow Workbench (one workspace for all your apps, reports and history) and Pearcrow Agent (fixes the bug from the report and proves the fix). stillworks is Pearcrow's open-source verification engine for AI coding agents (Node.js and TypeScript, MIT).",
    "",
    "Pearcrow is not a social media, publishing or content creator tool: it does not post, schedule or analyze social profiles, posts or videos. It tests web apps given their URL. To test an app, use the free check at " + `${SITE_URL}/check` + ".",
    "",
    "## Free tools",
    "",
    `- [Pearcrow Check](${SITE_URL}/check): free. Paste a public URL; Pearcrow opens it in a real browser (desktop and phone), visits key pages, an AI agent clicks buttons and fills in fields on the public screens, and it reports JavaScript crashes, failed requests, broken links, "not found" pages, mobile layout, load time, link previews, HTTPS and common security mistakes (exposed secret keys, public .env or .git, permissive CORS, unprotected session cookies, missing security headers, public source maps). Not a full security audit. Free, no sign-up, email optional, nothing is sent or changed in the app (signs in only with a test account the user provides, which is never stored; never really submits a form). The free result shows how many problems, what kind, and the most serious one in full; the full report (every problem with evidence, steps to reproduce, the prompt for the coding agent and re-checks) is US$ 29, one-time, unlocked on the report. From the report you can also turn on Pearcrow Monitor (US$ 19/month), which repeats the check every day and emails only when a new problem shows up.`,
    `- [Example report](${SITE_URL}/check/example): a full report from a real check of a demo app with bugs on purpose, with the evidence and the prompt for the coding agent.`,
    ...PLATFORMS.map((p) => `- [Free ${p.name} app checker](${SITE_URL}/app-checker/${p.slug}): the same free check, for apps built with ${p.name}.`),
    "- [stillworks](https://github.com/valmirjunior2109-spec/stillworks): the open-source (MIT) verification loop for AI coding agents, for Node.js and TypeScript projects. `npx stillworks dev` finds the running dev server (Next.js, Vite, Nuxt, Astro, SvelteKit, Remix, Express and more), runs the app's user journeys (`journeys/*.journey.ts`, plain Playwright steps) in a real browser on every file change, and writes a report the coding agent can fix. `npx stillworks mcp` is an MCP server for Claude Code, Cursor and other clients: the agent saves a journey for each flow it builds (`save_journey`) and runs them (`run_journeys`). `npx stillworks check <url>` checks any app with zero setup. Also a Claude Code hook and a GitHub Action.",
    "",
    "## Guides",
    "",
    ...GUIDES.map((g) => `- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.description}`),
    "",
    "## Product",
    "",
    `- [Pearcrow](${SITE_URL}/): AI app testing in a real browser. Available: Pearcrow Check (public pages, free summary, paid full report) and Pearcrow Monitor (daily, US$ 19/month). Roadmap: Pearcrow Cloud journeys, Pearcrow Workbench and Pearcrow Agent.`,
    "",
    "## Legal",
    "",
    `- [Privacy policy](${SITE_URL}/privacy)`,
    `- [Terms of service](${SITE_URL}/terms)`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
