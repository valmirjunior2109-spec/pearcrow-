import Link from "next/link";
import type { FaqItem } from "@/components/FaqList";
import { CHECK_LIMIT_PER_HOUR } from "@/lib/check/types";
import {
  FOUNDING_NEXT_PRICE,
  FOUNDING_PERKS_LAUNCH,
  FOUNDING_PERKS_LAUNCH_PT,
  FOUNDING_PERKS_NOW,
  FOUNDING_PERKS_NOW_PT,
  FOUNDING_PRICE_ENDS,
  FOUNDING_PRICE_WHY,
  FOUNDING_PRICE_WHY_PT,
  FOUNDING_PRICE_WHY_TITLE,
  FOUNDING_PRICE_WHY_TITLE_PT,
  FOUNDING_TERMS,
  PRO_PRICE,
  STILLWORKS_URL,
} from "@/lib/founding";
import type { Locale } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/lib/site";

/**
 * Os textos da home nos dois idiomas. A estrutura (seções, ícones, componentes) fica em components/home/HomePage.tsx;
 * aqui só o que se lê.
 *
 * Posicionamento (2026-12-30, docs/marca/posicionamento.md): monitoramento contínuo sem configurar nada. A pessoa cola a
 * URL uma vez e a Pearcrow testa o app publicado todo dia; o teste grátis é a porta de entrada. O Pro (de hora em hora,
 * com login, histórico, Slack e webhook) ainda não existe e aparece sempre como "em breve".
 *
 * Regra de honestidade: "disponível" só o que roda hoje neste repositório:
 *   - o teste grátis das páginas públicas (lib/check/run.ts), com o relatório para o agente e o "testar de novo";
 *   - o teste de cadastro (lib/check/signup.ts, beta), só depois da meta tag de verificação (lib/server/signup-verify.ts);
 *   - o Monitor diário das páginas públicas (lib/server/monitors.ts), grátis para um app por e-mail, com alerta por e-mail;
 *   - o stillworks (CLI e servidor MCP, open source).
 * O monitor é DIÁRIO: não escrever "24/7", "de hora em hora" nem "na hora" fora do que está marcado como "em breve".
 * A checagem de falhas comuns de segurança roda no teste e no Monitor (lib/check/security.ts); a correção no GitHub é do
 * plano (lib/server/fix.ts). Login e checkout automáticos, monitoramento contínuo de jornadas e o teste de permissões com
 * dois usuários estão em desenvolvimento.
 * Nada de depoimento, número de clientes, estatística ou certificação. A tela do hero é uma ilustração e diz isso.
 */

const R = FOUNDING_TERMS.refundDays;

const en = {
  meta: {
    title: "Your AI built the app. We watch it every day.",
    description:
      "Paste your URL once. Pearcrow tests your live app every day in a real browser and emails you when something new breaks, with a fix prompt for Claude Code or Cursor. Free for one app, no SDK, no setup.",
    keywords: [
      "stillworks",
      "verification loop for AI coding agents",
      "test AI-built app",
      "Claude Code testing",
      "MCP server testing",
      "Playwright user journeys",
      "Node.js",
      "TypeScript",
      "website monitoring for AI-built apps",
      "Cursor",
      "Lovable",
      "v0",
    ],
  },
  hero: {
    tag: "For apps built with Claude Code, Lovable, Base44, Bolt and Replit",
    h1: "Your AI built the app. We watch it every day so it stays alive.",
    // o trecho do h1 que ganha o marca-texto amarelo
    h1Mark: "We watch it every day",
    sub: "Paste your URL once. Our agent tests your live app every day like a real visitor and emails you when something new breaks, with a ready-to-paste fix prompt for Claude Code or Cursor.",
    description: "",
    commandLabel: "While you build · stillworks, free and open source",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Copy it from the box",
    github: "Star stillworks on GitHub",
    noTerminal: "Paste your app's URL. The first result takes one to two minutes.",
    ctaPrimary: "Test your app for free",
    previewCaption: "What the check gives you. Illustration: the app and its results are a made-up example.",
    liveLead: "App already live?",
    liveText: "Pearcrow Monitor checks it every day and emails you when something new breaks.",
    liveLink: "See the Monitor",
    builtFor: "Built for people who build with",
    pipeline: {
      check: "Check",
      fix: "Fix",
      caption: "Illustration: the apps and their results are made-up examples.",
      labels: {
        diagram: "How Pearcrow works: it checks your app's pages and requests, then sends the evidence to your coding agent",
        choosePreset: "Choose an example",
        presetList: "Example apps",
        switchPreset: "Next example",
        source: "checked",
        destination: "gets the evidence",
      },
      sources: [
        { id: "home", name: "/", status: "200 · loaded", category: "Home page" },
        { id: "login", name: "/login", status: "200 · loaded", category: "Sign-in page" },
        { id: "dashboard", name: "/dashboard", status: "JavaScript crash", category: "App page" },
        { id: "api", name: "/api/notes", status: "401 Unauthorized", category: "API request" },
        { id: "pricing", name: "/pricing", status: "404 Not found", category: "Linked page" },
      ],
      destinations: [
        { id: "claude", name: "Claude Code", status: "Prompt ready", category: "Coding agent" },
        { id: "cursor", name: "Cursor", status: "Prompt ready", category: "Coding agent" },
        { id: "agent", name: "Any coding agent", status: "Copy as Markdown", category: "Fix prompt" },
        { id: "report", name: "Report link", status: "Share with your team", category: "Report" },
      ],
      presets: [
        {
          id: "notes",
          label: "acme-notes.lovable.app",
          summary: "Example: acme-notes.lovable.app, 3 problems found.",
          segments: [{ text: "Checked " }, { text: "acme-notes.lovable.app", bold: true }, { text: " · " }, { text: "3 problems", bold: true }, { text: " found" }],
          findings: [
            { id: "f1", label: "TypeError /dashboard", kind: "error" },
            { id: "f2", label: "401 /api/notes", kind: "error" },
            { id: "f3", label: "404 /pricing", kind: "error" },
            { id: "f4", label: "200 /", kind: "ok", dimmed: true },
            { id: "f5", label: "200 /login", kind: "ok", dimmed: true },
          ],
          activeSourceIds: ["dashboard", "api", "pricing"],
          activeDestinationIds: ["claude", "cursor", "agent", "report"],
        },
        {
          id: "shop",
          label: "plant-shop.vercel.app",
          summary: "Example: plant-shop.vercel.app, 1 problem found.",
          segments: [{ text: "Checked " }, { text: "plant-shop.vercel.app", bold: true }, { text: " · " }, { text: "1 problem", bold: true }, { text: " found" }],
          findings: [
            { id: "f1", label: "500 /api/cart", kind: "error" },
            { id: "f2", label: "200 /", kind: "ok", dimmed: true },
            { id: "f3", label: "200 /login", kind: "ok", dimmed: true },
          ],
          activeSourceIds: ["api"],
          activeDestinationIds: ["claude", "report"],
        },
        {
          id: "studio",
          label: "studio.replit.app",
          summary: "Example: studio.replit.app, no problems found.",
          segments: [{ text: "Checked " }, { text: "studio.replit.app", bold: true }, { text: " · " }, { text: "no problems", bold: true }, { text: " found" }],
          findings: [
            { id: "f1", label: "200 /", kind: "ok" },
            { id: "f2", label: "200 /login", kind: "ok" },
            { id: "f3", label: "200 /dashboard", kind: "ok" },
          ],
          activeSourceIds: ["home", "login", "dashboard"],
          activeDestinationIds: ["report"],
        },
      ] as { id: string; label: string; summary: string; segments: { text: string; bold?: boolean }[]; findings: { id: string; label: string; kind: "error" | "ok"; dimmed?: boolean }[]; activeSourceIds: string[]; activeDestinationIds: string[] }[],
    },
  },
  // a tela do hero: uma ilustração do `stillworks dev` (não é um resultado real)
  console: {
    label: "Illustration of stillworks dev catching a bug an agent introduced",
    caption: "Illustration. The app and its results are a made-up example.",
    window: "terminal · stillworks dev",
    lines: [
      { kind: "found", text: "● http://localhost:3000 · Next.js" },
      { kind: "pass", text: "✓ all 3 journeys passed · 2.4s" },
      { kind: "muted", text: "watching for changes" },
      { kind: "agent", text: "Claude Code edited app/api/signup/route.ts" },
      { kind: "fail", text: "✗ 1 of 3 journeys failed · 10.6s" },
      { kind: "detail", text: 'signup  failed at step 4/4: "See the welcome screen"' },
      { kind: "detail", text: "POST /api/signup → 500" },
      { kind: "report", text: "for your agent: verify-report/REPORT.md" },
      { kind: "agent", text: "Claude Code read the report and fixed the route" },
      { kind: "pass", text: "✓ all 3 journeys passed · 2.3s" },
    ] as { kind: "found" | "pass" | "muted" | "agent" | "fail" | "detail" | "report"; text: string }[],
  },
  // a tela do Monitor, na seção do Cloud: uma ilustração (não é um resultado real)
  monitor: {
    label: "Illustration of the Pearcrow Monitor checking an app",
    caption: "Product illustration. The app and its results are a made-up example.",
    window: "Pearcrow · Monitor",
    project: "App",
    host: "acme-app.vercel.app",
    connected: "Monitored daily",
    agentTitle: "Today's check",
    agentState: "Running",
    log: [
      "Opened the app in Chromium (desktop and phone)",
      "Visited 6 public pages and followed internal links",
      "Compared with yesterday's check",
      "Writing the alert…",
    ],
    progressTitle: "Daily check",
    progressStep: "Comparing with yesterday · 6 of 6 pages",
    issuesTitle: "New since yesterday",
    issues: [
      { level: "critical", text: "/pricing returns 500 after the last deploy" },
      { level: "warning", text: "TypeError on /dashboard: plan is undefined" },
    ] as { level: "critical" | "warning"; text: string }[],
    reportTitle: "Email",
    reportText: "2 new problems, with the failing request and a prompt for your coding agent",
    reportAction: "Copy for Claude Code",
  },
  problem: {
    eyebrow: "The problem",
    title: "It worked on launch day. Nobody checked since.",
    items: [
      {
        title: "Your agent says it's done",
        text: "Cursor, Claude Code or Lovable finish the task and the code compiles. Nobody opened the app to see if the page actually works.",
      },
      {
        title: "It breaks after the deploy",
        text: "A missing environment variable, a 404 on a linked page, a request that returns 401 in production. It worked yesterday, and on your machine.",
      },
      {
        title: "Your users find it first",
        text: "Most of these errors only show up in the browser console. Your visitor sees a blank screen and leaves without telling you.",
      },
      {
        title: "It works, and it leaks",
        text: "A secret key in the browser code or a public .env breaks nothing, so nobody notices. Anyone who looks can use it.",
      },
    ],
  },
  ecosystem: {
    eyebrow: "While you build, and after you ship",
    title: "stillworks on your machine. Pearcrow Cloud on your live app.",
    sub: "Same browser checks, same report written for your agent. stillworks is free and open source; Pearcrow Cloud needs no terminal.",
    cards: [
      {
        name: "stillworks",
        status: "Open source · available",
        text: "The loop on your machine: finds your dev server, runs your journeys on every change, and your agent writes new ones through MCP. CLI, Claude Code hook, MCP server and GitHub Action. MIT.",
        cta: "Get it on GitHub",
      },
      {
        name: "Pearcrow Cloud",
        status: "Available for public pages",
        text: "The same checks on your deployed app, with no terminal: a free report in two minutes, and the Monitor, which checks every day and emails you when something new breaks.",
        cta: "Check my app free",
      },
    ],
  },
  how: {
    eyebrow: "How it works",
    title: "Paste the URL once. We take it from there.",
    sub: "No SDK, no install and no access to your code. Pearcrow opens the app you deployed the way a visitor uses it.",
    steps: [
      {
        title: "Paste your URL",
        text: "Any public web app: Vercel, Netlify, Lovable, Replit or anywhere else. No sign-up needed.",
      },
      {
        title: "An AI agent uses it",
        text: "In a real browser, it goes through your screens, clicks buttons, opens menus and fills in fields, and you watch it live. Whatever breaks is repeated to make sure. Nothing it does sends or changes data. It also looks for exposed secret keys and other common security mistakes.",
      },
      {
        title: "Turn on the daily check",
        text: "You see the full report right away: every problem, the failing request and the steps to reproduce. Leave your email on it and Pearcrow repeats the test every day, on its own.",
      },
      {
        title: "Something broke? You get the fix prompt",
        text: "We compare each day with the one before and email you only when something new breaks, with the error and a prompt to paste into Claude Code, Cursor or Lovable.",
      },
    ],
    today: "The daily check covers the public part of your app. A check you run yourself can also use the area behind the login, with a test account. Neither sends or changes data, so they stop before finishing a purchase.",
  },
  privacy: {
    eyebrow: "Privacy-first",
    title: "Your code. Your data. Your control.",
    sub: "Pearcrow tests the app you deploy, not your source code. Here is exactly what it can do, and what it keeps.",
    items: [
      {
        title: "Customer-controlled access",
        text: "Pearcrow never asks for your repository, your code or your keys. It tests the URL you give it. Tests that submit forms only run after you add a verification meta tag to your site, and stop running when you remove it.",
      },
      {
        title: "Least privilege",
        text: "The check only logs in if you give it a test account, which is never saved, and anything the agent does that would send or change data is stopped before leaving the browser. It skips “log out” and “delete”. The sign-up test only presses your sign-up form's submit button, never solves a CAPTCHA and never uses social login.",
      },
      {
        title: "Isolated execution",
        text: "Every test runs in its own fresh browser that's closed when the test ends, so no cookies or sessions carry over between tests. Local addresses and private networks are blocked.",
      },
      {
        title: "What's processed, where, and what's kept",
        text: "We process the pages we open, the errors and failed requests we see, and screenshots. Tests run on Vercel; check reports are stored in Supabase, with keys, tokens and emails redacted from the evidence, and you can delete a report and its screenshots anytime. Sign-up test results go back to your browser and aren't saved. We store a one-way hash of your IP, never the IP itself.",
      },
    ],
    link: "Read the privacy policy",
    points: [
      "Never sends or changes data in your app",
      "No code, repository or keys needed; test accounts are never saved",
      "A fresh, isolated browser for every check",
      "Secrets redacted from reports; delete any report anytime",
    ],
  },
  roadmap: {
    eyebrow: "Roadmap",
    title: "Where Pearcrow is going.",
    sub: "What you can use today, and the path ahead, labeled honestly, with no dates yet.",
    stages: [
      {
        name: "Pearcrow Check",
        status: "Available now",
        text: "A free real-browser check of your app, on desktop and phone, including common security mistakes like exposed secret keys. Every problem comes with evidence, steps to reproduce and the prompt for your coding agent.",
      },
      {
        name: "Pearcrow Monitor",
        status: "Available now",
        text: "The same check every day on your live app, with an email and a fix prompt only when something new breaks. Free for one app.",
      },
      {
        name: "Pearcrow Pro",
        status: "Next",
        text: `Checks every hour, the area behind the login, the history of what broke and when, and alerts on Slack and webhook. Planned at ${PRO_PRICE}/month. Not on sale yet.`,
      },
      {
        name: "Pearcrow Cloud",
        status: "In development",
        text: "Purchases and sign-ups tested to the end, in your test environment, each run compared with the last version that worked, plus a permission test with two users, to see if one can open the other's data.",
      },
      {
        name: "Pearcrow Workbench",
        status: "Planned",
        text: "One workspace for all your apps: every check, report and journey, and your team in the same place.",
      },
      {
        name: "Pearcrow Agent",
        status: "Planned",
        text: "Takes the report, fixes the bug in your repository and proves the fix in a real browser before you review it. Nothing is applied without you.",
      },
    ],
    engine: "Underneath it all is stillworks, our open-source verification engine (MIT), which already runs on developers' machines with Claude Code and Cursor.",
    engineLink: "stillworks on GitHub",
    lockTitle: "Want it all at today's price?",
    lockText: "The founding plan is US$ 19/month: daily monitoring now, and Cloud journeys at the same price when they launch.",
    lockCta: "See the founding plan",
  },
  plans: {
    eyebrow: "Pricing",
    title: "Free every day. Pro when you need every hour.",
    sub: "Daily monitoring of one app is free, with the full report and the fix prompt. Pro is what we're building next.",
    free: {
      name: "Free",
      price: "US$ 0",
      tagline: "One app, checked every day",
      items: [
        "1 monitored app, checked automatically every day on its public pages",
        "An email when something new breaks, with the error and the fix prompt",
        "The full report: every problem, the evidence and the steps to reproduce",
        "Common security mistakes: exposed secret keys, private files left public, missing protections",
        `Run a check yourself anytime, up to ${CHECK_LIMIT_PER_HOUR} per hour`,
      ],
      note: "No sign-up or card. Run the check, then turn on the daily monitor from your report.",
      cta: "Monitor my app for free",
    },
    pro: {
      name: "Pro",
      badge: "Coming soon",
      price: PRO_PRICE,
      cadence: "/month",
      tagline: "For apps with customers. Not on sale yet",
      items: [
        "Checks every hour",
        "The area behind the login, with a test account",
        "History: when it was up, what broke and when it came back",
        "Alerts by email, Slack and webhook",
        "Everything in Free",
      ],
      cta: "I want Pro",
      done: "Noted, thank you.",
      note: "One click tells us to build it. Nothing is charged and we don't ask for your email.",
      doneNote: `Want to say what you need, or hear when it opens? Write to ${SUPPORT_EMAIL}.`,
    },
    founding: {
      name: "Founding plan",
      badge: `US$ 19 until ${FOUNDING_PRICE_ENDS.en}, then ${FOUNDING_NEXT_PRICE}`,
      tagline: "Your app checked every day, and an email when something new breaks. The roadmap comes at the same price as it launches.",
      first: `Best started from your report: run the free check, then turn on daily monitoring there. It also unlocks that full report. Your first payment is refundable on request within ${R} days.`,
      perksTitle: "What you get:",
      whyTitle: FOUNDING_PRICE_WHY_TITLE,
      why: [...FOUNDING_PRICE_WHY] as string[],
      perks: [...FOUNDING_PERKS_NOW] as string[],
      launchTitle: "Included at the same price when they launch (in development, no date yet):",
      launchPerks: [...FOUNDING_PERKS_LAUNCH] as string[],
      billingA: "Charged",
      billingB: ` from the day you subscribe. Cancel yourself anytime at /billing; your first payment is refundable on request within ${R} days.`,
      cta: "Subscribe to the founding plan",
      details: "Everything in the founding plan",
      secure: "Secure payments by Stripe. Cancel yourself anytime at",
      terms: "Full terms",
    },
  },
  faqTitle: "Questions",
  faq: [
    {
      q: "What is Pearcrow?",
      a: "Monitoring for apps built with AI, with nothing to install. You paste your URL once, and every day Pearcrow opens your live app in a real browser, uses it like a visitor and emails you when something new breaks, with a prompt your coding agent can act on. It's built for apps made with Claude Code, Cursor, Lovable, Replit, Bolt and v0. It isn't a social media or publishing tool.",
    },
    {
      q: "How often does it check my app?",
      a: "Once a day. Each run is compared with the one before, and we only email you when something new breaks: what was already broken isn't repeated. You can also run a check yourself anytime. Checks every hour are planned for Pro.",
    },
    {
      q: "Do I need to install an SDK or change my code?",
      a: "No. There's no SDK, no script and no setup. Pearcrow works from the outside, with your URL only.",
    },
    {
      q: "Does Pearcrow need access to my code or repository?",
      a: "No. Pearcrow tests the deployed app through its URL, the way a visitor would. It never asks for your repository, your source code or your keys, and nothing in your code changes.",
    },
    {
      q: "What happens to my data?",
      a: (
        <>
          Check reports (the pages opened, errors, failed requests and screenshots) are stored so you can share them and run them again. Anyone with a report&apos;s link can view it, it isn&apos;t indexed, and you can delete it with
          its screenshots from the browser you used. Sign-up test results aren&apos;t saved. Details are in the <Link href="/privacy">privacy policy</Link>.
        </>
      ),
    },
    {
      q: "Which apps are supported?",
      a: "Any public web app you own or are allowed to test, on Vercel, Netlify, Replit, Lovable or anywhere else. Local addresses (localhost) and private networks can't be tested from the website; use stillworks for those.",
    },
    {
      q: "Does it test login or checkout?",
      a: "The agent uses every public screen it can reach, sign-up, login, cart and checkout included, up to the point where data would be sent. In a check you run yourself, with a test account, it also signs in and uses the area behind the login. The daily monitor covers only the public part for now, because we don't save passwords. It doesn't complete a purchase yet: that's on the roadmap.",
    },
    {
      q: "Does Pearcrow fix bugs for me?",
      a: "Not directly. The report and the alert email are written so your own coding agent can fix them: each problem comes with the evidence, the steps to reproduce and a prompt you paste into Claude Code, Cursor or Lovable. Then you run the check again from the report to confirm. Having Pearcrow open the pull request is on the roadmap.",
    },
    {
      q: "Does Pearcrow check security?",
      a: "It looks for common mistakes in AI-built apps: secret keys exposed in the browser, .env and .git left public, an API that trusts any website, session cookies without protection, missing security headers and published source code. The free check points them out. It doesn't test whether one user can open another's data yet, and it isn't a full security audit.",
    },
    {
      q: "I build apps for clients. Does Pearcrow work for agencies and freelancers?",
      a: `Yes. Run the free check on each client app before you hand it over. The free plan monitors one app per email. Need to monitor many client sites? Email ${SUPPORT_EMAIL} and tell us how many.`,
    },
    {
      q: "What does it cost?",
      a: `Nothing today. The check, the full report and the daily monitoring of one app are free, with no card. Pro, planned at ${PRO_PRICE}/month, will add checks every hour, the area behind the login, history and alerts on Slack and webhook. It isn't on sale yet.`,
    },
  ] as FaqItem[],
  final: {
    title: "Know it broke before your users do.",
    text: "Paste your app's URL. You get the first report in one to two minutes, and from there you turn on the daily check. Free, no card, and nothing changes in your app.",
    submit: "Subscribe to the founding plan",
    terms: ` from the day you subscribe. Cancel yourself anytime; your first payment is refundable on request within ${R} days.`,
    checkTitle: "Ready to pay now?",
    checkText: "The founding plan checks your public pages every day, emails you only when something new breaks, and locks your price for what's next.",
    signupLead: "Want your sign-up tested too?",
    signupLink: "Run the sign-up test",
  },
};

export type HomeCopy = typeof en;

const pt: HomeCopy = {
  meta: {
    title: "A IA fez o seu app. A gente vigia todo dia.",
    description:
      "Cole a URL uma vez. A Pearcrow testa seu app no ar todo dia, num navegador real, e te avisa por e-mail quando algo novo quebra, com o prompt de correção para o Claude Code ou o Cursor. Grátis para um app, sem SDK e sem configurar nada.",
    keywords: [
      "stillworks",
      "loop de verificação para agentes de IA",
      "testar app feito com IA",
      "testes com Claude Code",
      "servidor MCP de testes",
      "jornadas com Playwright",
      "Node.js",
      "TypeScript",
      "monitorar site feito com IA",
      "Cursor",
      "Lovable",
      "v0",
    ],
  },
  hero: {
    tag: "Para apps feitos com Claude Code, Lovable, Base44, Bolt e Replit",
    h1: "A IA fez o seu app. A gente vigia todo dia para ele seguir no ar.",
    h1Mark: "A gente vigia todo dia",
    sub: "Cole a URL uma vez. Nosso agente testa seu app no ar todo dia, como um visitante de verdade, e te avisa por e-mail quando algo novo quebra, com o prompt de correção pronto para colar no Claude Code ou no Cursor.",
    description: "",
    commandLabel: "Enquanto você constrói · stillworks, grátis e open source",
    copy: "Copiar",
    copied: "Copiado",
    copyFailed: "Copie da caixa",
    github: "Dar estrela no stillworks no GitHub",
    noTerminal: "Cole a URL do seu app. O primeiro resultado sai em um a dois minutos.",
    ctaPrimary: "Testar meu app grátis",
    previewCaption: "O que o teste te entrega. Ilustração: o app e os resultados são um exemplo inventado.",
    liveLead: "App já no ar?",
    liveText: "O Pearcrow Monitor verifica todo dia e te avisa por e-mail quando algo novo quebra.",
    liveLink: "Conhecer o Monitor",
    builtFor: "Feito para quem constrói com",
    pipeline: {
      check: "Testa",
      fix: "Corrige",
      caption: "Ilustração: os apps e os resultados são exemplos inventados.",
      labels: {
        diagram: "Como a Pearcrow funciona: testa as páginas e requisições do seu app e manda a evidência para o seu agente de código",
        choosePreset: "Escolher um exemplo",
        presetList: "Apps de exemplo",
        switchPreset: "Próximo exemplo",
        source: "testado",
        destination: "recebe a evidência",
      },
      sources: [
        { id: "home", name: "/", status: "200 · carregou", category: "Página inicial" },
        { id: "login", name: "/login", status: "200 · carregou", category: "Página de login" },
        { id: "dashboard", name: "/dashboard", status: "Erro de JavaScript", category: "Página do app" },
        { id: "api", name: "/api/notes", status: "401 Não autorizado", category: "Requisição de API" },
        { id: "pricing", name: "/pricing", status: "404 Não encontrada", category: "Página com link" },
      ],
      destinations: [
        { id: "claude", name: "Claude Code", status: "Prompt pronto", category: "Agente de código" },
        { id: "cursor", name: "Cursor", status: "Prompt pronto", category: "Agente de código" },
        { id: "agent", name: "Qualquer agente", status: "Copiar em Markdown", category: "Prompt de correção" },
        { id: "report", name: "Link do relatório", status: "Compartilhe com o time", category: "Relatório" },
      ],
      presets: [
        {
          id: "notes",
          label: "acme-notes.lovable.app",
          summary: "Exemplo: acme-notes.lovable.app, 3 problemas encontrados.",
          segments: [{ text: "Testamos " }, { text: "acme-notes.lovable.app", bold: true }, { text: " · " }, { text: "3 problemas", bold: true }, { text: " encontrados" }],
          findings: [
            { id: "f1", label: "TypeError /dashboard", kind: "error" },
            { id: "f2", label: "401 /api/notes", kind: "error" },
            { id: "f3", label: "404 /pricing", kind: "error" },
            { id: "f4", label: "200 /", kind: "ok", dimmed: true },
            { id: "f5", label: "200 /login", kind: "ok", dimmed: true },
          ],
          activeSourceIds: ["dashboard", "api", "pricing"],
          activeDestinationIds: ["claude", "cursor", "agent", "report"],
        },
        {
          id: "shop",
          label: "plant-shop.vercel.app",
          summary: "Exemplo: plant-shop.vercel.app, 1 problema encontrado.",
          segments: [{ text: "Testamos " }, { text: "plant-shop.vercel.app", bold: true }, { text: " · " }, { text: "1 problema", bold: true }, { text: " encontrado" }],
          findings: [
            { id: "f1", label: "500 /api/cart", kind: "error" },
            { id: "f2", label: "200 /", kind: "ok", dimmed: true },
            { id: "f3", label: "200 /login", kind: "ok", dimmed: true },
          ],
          activeSourceIds: ["api"],
          activeDestinationIds: ["claude", "report"],
        },
        {
          id: "studio",
          label: "studio.replit.app",
          summary: "Exemplo: studio.replit.app, nenhum problema encontrado.",
          segments: [{ text: "Testamos " }, { text: "studio.replit.app", bold: true }, { text: " · " }, { text: "nenhum problema", bold: true }, { text: " encontrado" }],
          findings: [
            { id: "f1", label: "200 /", kind: "ok" },
            { id: "f2", label: "200 /login", kind: "ok" },
            { id: "f3", label: "200 /dashboard", kind: "ok" },
          ],
          activeSourceIds: ["home", "login", "dashboard"],
          activeDestinationIds: ["report"],
        },
      ],
    },
  },
  console: {
    label: "Ilustração do stillworks dev pegando um bug que o agente criou",
    caption: "Ilustração. O app e os resultados são um exemplo inventado.",
    window: "terminal · stillworks dev",
    lines: [
      { kind: "found", text: "● http://localhost:3000 · Next.js" },
      { kind: "pass", text: "✓ all 3 journeys passed · 2.4s" },
      { kind: "muted", text: "watching for changes" },
      { kind: "agent", text: "O Claude Code editou app/api/signup/route.ts" },
      { kind: "fail", text: "✗ 1 of 3 journeys failed · 10.6s" },
      { kind: "detail", text: 'signup  failed at step 4/4: "See the welcome screen"' },
      { kind: "detail", text: "POST /api/signup → 500" },
      { kind: "report", text: "for your agent: verify-report/REPORT.md" },
      { kind: "agent", text: "O Claude Code leu o relatório e corrigiu a rota" },
      { kind: "pass", text: "✓ all 3 journeys passed · 2.3s" },
    ],
  },
  monitor: {
    label: "Ilustração do Pearcrow Monitor verificando um app",
    caption: "Ilustração do produto. O app e os resultados são um exemplo inventado.",
    window: "Pearcrow · Monitor",
    project: "App",
    host: "acme-app.vercel.app",
    connected: "Monitorado todo dia",
    agentTitle: "Verificação de hoje",
    agentState: "Rodando",
    log: [
      "Abriu o app no Chromium (computador e celular)",
      "Visitou 6 páginas públicas e seguiu os links internos",
      "Comparou com a verificação de ontem",
      "Escrevendo o alerta…",
    ],
    progressTitle: "Verificação diária",
    progressStep: "Comparando com ontem · 6 de 6 páginas",
    issuesTitle: "Novos desde ontem",
    issues: [
      { level: "critical", text: "/pricing responde 500 depois do último deploy" },
      { level: "warning", text: "TypeError em /dashboard: plan is undefined" },
    ],
    reportTitle: "E-mail",
    reportText: "2 problemas novos, com a requisição que falhou e um prompt para o seu agente de código",
    reportAction: "Copiar para o Claude Code",
  },
  problem: {
    eyebrow: "O problema",
    title: "Funcionou no lançamento. Depois, ninguém mais conferiu.",
    items: [
      {
        title: "O agente diz que terminou",
        text: "O Cursor, o Claude Code ou o Lovable terminam a tarefa e o código compila. Ninguém abriu o app para ver se a página funciona de verdade.",
      },
      {
        title: "Quebra depois do deploy",
        text: "Uma variável de ambiente que faltou, um 404 numa página com link, uma requisição que dá 401 em produção. Ontem funcionava, e na sua máquina também.",
      },
      {
        title: "Seu usuário descobre primeiro",
        text: "A maioria desses erros só aparece no console do navegador. Quem visita vê uma tela em branco e vai embora sem te avisar.",
      },
      {
        title: "Funciona, e está vazando",
        text: "Uma chave secreta no código do navegador ou um .env público não quebra nada, então ninguém percebe. Quem procurar consegue usar.",
      },
    ],
  },
  ecosystem: {
    eyebrow: "Enquanto você constrói, e depois do deploy",
    title: "O stillworks na sua máquina. O Pearcrow Cloud no seu app no ar.",
    sub: "Os mesmos testes no navegador, o mesmo relatório escrito para o seu agente. O stillworks é grátis e open source; o Pearcrow Cloud não precisa de terminal.",
    cards: [
      {
        name: "stillworks",
        status: "Open source · disponível",
        text: "O loop na sua máquina: encontra seu servidor de desenvolvimento, roda suas jornadas a cada mudança, e seu agente escreve novas pelo MCP. CLI, hook do Claude Code, servidor MCP e GitHub Action. Licença MIT.",
        cta: "Ver no GitHub",
      },
      {
        name: "Pearcrow Cloud",
        status: "Disponível para páginas públicas",
        text: "Os mesmos testes no seu app publicado, sem terminal: relatório grátis em dois minutos e o Monitor, que verifica todo dia e te avisa por e-mail quando algo novo quebra.",
        cta: "Testar meu app grátis",
      },
    ],
  },
  how: {
    eyebrow: "Como funciona",
    title: "Cole a URL uma vez. O resto é com a gente.",
    sub: "Sem SDK, sem instalar nada e sem acesso ao seu código. A Pearcrow abre o app publicado do jeito que um visitante usa.",
    steps: [
      {
        title: "Cole sua URL",
        text: "Qualquer app web público: Vercel, Netlify, Lovable, Replit ou qualquer lugar. Não precisa de cadastro.",
      },
      {
        title: "Um agente de IA usa o app",
        text: "Num navegador real, ele passa pelas telas, clica nos botões, abre menus e preenche campos, e você acompanha ao vivo. O que quebra é repetido para ter certeza. Nada do que ele faz envia ou muda dados. Também procura chaves secretas expostas e outros erros comuns de segurança.",
      },
      {
        title: "Ligue o teste diário",
        text: "Você vê o relatório completo na hora: todos os problemas, a requisição que falhou e os passos para reproduzir. Deixe seu e-mail nele e a Pearcrow repete o teste todo dia, sozinha.",
      },
      {
        title: "Quebrou? Você recebe o prompt de correção",
        text: "Comparamos cada dia com o anterior e só mandamos e-mail quando algo novo quebra, com o erro e um prompt para colar no Claude Code, no Cursor ou no Lovable.",
      },
    ],
    today: "O teste diário cobre a parte pública do seu app. O teste que você mesmo roda também pode usar a área com login, com uma conta de teste. Nenhum dos dois envia nem muda dados, então param antes de concluir uma compra.",
  },
  privacy: {
    eyebrow: "Privacidade em primeiro lugar",
    title: "Seu código. Seus dados. Seu controle.",
    sub: "A Pearcrow testa o app que você publica, não o seu código-fonte. Aqui está exatamente o que ela pode fazer, e o que ela guarda.",
    items: [
      {
        title: "Acesso controlado por você",
        text: "A Pearcrow nunca pede seu repositório, seu código nem suas chaves. Ela testa a URL que você dá. Testes que enviam formulários só rodam depois que você coloca uma meta tag de verificação no seu site, e param quando você a remove.",
      },
      {
        title: "O mínimo de permissão",
        text: "O teste só faz login se você der uma conta de teste, que nunca é salva, e o que o agente faz que enviaria ou mudaria dados é parado antes de sair do navegador. Ele pula “sair” e “apagar”. O teste de cadastro só aperta o botão de envio do formulário de cadastro, nunca resolve CAPTCHA e nunca usa login social.",
      },
      {
        title: "Execução isolada",
        text: "Cada teste roda num navegador novo, que é fechado quando o teste termina: nenhum cookie ou sessão passa de um teste para outro. Endereços locais e redes privadas são bloqueados.",
      },
      {
        title: "O que é processado, onde, e o que fica guardado",
        text: "Processamos as páginas que abrimos, os erros e requisições com falha que vemos, e prints. Os testes rodam na Vercel; os relatórios ficam no Supabase, com chaves, tokens e e-mails removidos da evidência, e você pode apagar um relatório e seus prints quando quiser. O resultado do teste de cadastro volta para o seu navegador e não é salvo. Guardamos um hash do seu IP, nunca o IP.",
      },
    ],
    link: "Ler a política de privacidade (em inglês)",
    points: [
      "Nunca envia nem muda dados no seu app",
      "Sem acesso a código, repositório ou chaves; contas de teste nunca são salvas",
      "Um navegador novo e isolado a cada teste",
      "Segredos apagados dos relatórios; apague qualquer relatório quando quiser",
    ],
  },
  roadmap: {
    eyebrow: "Roadmap",
    title: "Para onde a Pearcrow vai.",
    sub: "O que você usa hoje, e o caminho à frente, marcado com honestidade e ainda sem datas.",
    stages: [
      {
        name: "Pearcrow Check",
        status: "Disponível agora",
        text: "Um teste grátis do seu app num navegador real, no computador e no celular, incluindo erros comuns de segurança, como chaves secretas expostas. Cada problema vem com evidência, passos para reproduzir e o prompt para o seu agente de IA.",
      },
      {
        name: "Pearcrow Monitor",
        status: "Disponível agora",
        text: "O mesmo teste todo dia no seu app no ar, com e-mail e prompt de correção só quando algo novo quebra. Grátis para um app.",
      },
      {
        name: "Pearcrow Pro",
        status: "Próximo",
        text: `Teste de hora em hora, a área com login, o histórico do que quebrou e quando, e alertas no Slack e por webhook. Preço previsto: ${PRO_PRICE}/mês. Ainda não está à venda.`,
      },
      {
        name: "Pearcrow Cloud",
        status: "Em desenvolvimento",
        text: "Compras e cadastros testados até o fim, no seu ambiente de testes, cada execução comparada com a última versão que funcionava, e um teste de permissões com dois usuários, para ver se um abre os dados do outro.",
      },
      {
        name: "Pearcrow Workbench",
        status: "Planejado",
        text: "Um espaço de trabalho para todos os seus apps: cada teste, relatório e jornada, e seu time no mesmo lugar.",
      },
      {
        name: "Pearcrow Agent",
        status: "Planejado",
        text: "Pega o relatório, corrige o bug no seu repositório e prova a correção num navegador real antes de você revisar. Nada é aplicado sem você.",
      },
    ],
    engine: "Por baixo de tudo está o stillworks, nosso motor de verificação open source (MIT), que já roda na máquina de devs com Claude Code e Cursor.",
    engineLink: "stillworks no GitHub",
    lockTitle: "Quer tudo pelo preço de hoje?",
    lockText: "O Plano Fundador custa US$ 19/mês: monitoramento diário agora, e as jornadas do Cloud no mesmo preço quando lançarem.",
    lockCta: "Ver o Plano Fundador",
  },
  plans: {
    eyebrow: "Preços",
    title: "Todo dia, grátis. De hora em hora, no Pro.",
    sub: "Vigiar um app todo dia é grátis, com o relatório completo e o prompt de correção. O Pro é o que vamos construir em seguida.",
    free: {
      name: "Grátis",
      price: "US$ 0",
      tagline: "Um app, testado todo dia",
      items: [
        "1 app monitorado, com teste automático todo dia nas páginas públicas",
        "Um e-mail quando algo novo quebra, com o erro e o prompt de correção",
        "O relatório completo: todos os problemas, a evidência e os passos para reproduzir",
        "Erros comuns de segurança: chaves secretas expostas, arquivos privados públicos, proteções ausentes",
        `Teste você mesmo quando quiser, até ${CHECK_LIMIT_PER_HOUR} por hora`,
      ],
      note: "Sem cadastro e sem cartão. Rode o teste e ligue o monitor diário no seu relatório.",
      cta: "Monitorar meu app grátis",
    },
    pro: {
      name: "Pro",
      badge: "Em breve",
      price: PRO_PRICE,
      cadence: "/mês",
      tagline: "Para apps com clientes. Ainda não está à venda",
      items: [
        "Teste de hora em hora",
        "A área com login, usando uma conta de teste",
        "Histórico: quando ficou no ar, o que quebrou e quando voltou",
        "Alertas por e-mail, Slack e webhook",
        "Tudo do plano grátis",
      ],
      cta: "Quero o Pro",
      done: "Anotado, obrigado.",
      note: "Um clique nos diz para construir. Nada é cobrado e não pedimos seu e-mail.",
      doneNote: `Quer contar o que precisa, ou saber quando abrir? Escreva para ${SUPPORT_EMAIL}.`,
    },
    founding: {
      name: "Plano Fundador",
      badge: `US$ 19 até ${FOUNDING_PRICE_ENDS.pt}, depois ${FOUNDING_NEXT_PRICE}`,
      tagline: "Seu app testado todo dia, e um e-mail quando algo novo quebra. O roadmap entra no mesmo preço conforme for lançando.",
      first: `O melhor começo é o seu relatório: faça o teste grátis e ligue o monitor diário por lá. Isso também abre aquele relatório completo. A primeira mensalidade é reembolsável a pedido em até ${R} dias.`,
      perksTitle: "O que você recebe:",
      whyTitle: FOUNDING_PRICE_WHY_TITLE_PT,
      why: [...FOUNDING_PRICE_WHY_PT] as string[],
      perks: [...FOUNDING_PERKS_NOW_PT] as string[],
      launchTitle: "Incluído no mesmo preço quando lançar (em desenvolvimento, sem data):",
      launchPerks: [...FOUNDING_PERKS_LAUNCH_PT] as string[],
      billingA: "Cobrado",
      billingB: ` a partir do dia em que você assina. Cancele sozinho quando quiser em /pt/billing; a primeira mensalidade é reembolsável a pedido em até ${R} dias.`,
      cta: "Assinar o Plano Fundador",
      details: "Tudo sobre o Plano Fundador",
      secure: "Pagamento seguro pelo Stripe. Cancele sozinho quando quiser em",
      terms: "Termos completos (em inglês)",
    },
  },
  faqTitle: "Dúvidas",
  faq: [
    {
      q: "O que é a Pearcrow?",
      a: "Monitoramento para apps feitos com IA, sem instalar nada. Você cola a URL uma vez e, todo dia, a Pearcrow abre seu app no ar num navegador real, usa como um visitante e te avisa por e-mail quando algo novo quebra, com um prompt que seu agente de IA consegue usar. É feita para apps criados com Claude Code, Cursor, Lovable, Replit, Bolt e v0. Não é uma ferramenta de redes sociais nem de publicação.",
    },
    {
      q: "Com que frequência ela testa meu app?",
      a: "Uma vez por dia. Cada execução é comparada com a anterior, e só mandamos e-mail quando algo novo quebra: o que já estava quebrado não se repete. Você também pode rodar um teste quando quiser. O teste de hora em hora está previsto para o Pro.",
    },
    {
      q: "Preciso instalar um SDK ou mudar meu código?",
      a: "Não. Não tem SDK, script nem configuração. A Pearcrow funciona por fora, só com a sua URL.",
    },
    {
      q: "A Pearcrow precisa de acesso ao meu código ou repositório?",
      a: "Não. A Pearcrow testa o app publicado pela URL, como um visitante faria. Ela nunca pede seu repositório, seu código-fonte nem suas chaves, e nada muda no seu código.",
    },
    {
      q: "O que acontece com os meus dados?",
      a: (
        <>
          Os relatórios do teste (as páginas abertas, erros, requisições com falha e prints) ficam guardados para você compartilhar e rodar de novo. Quem tem o link do relatório consegue ver, ele não é indexado, e você pode
          apagá-lo com os prints no navegador que usou. O resultado do teste de cadastro não é salvo. Os detalhes estão na <Link href="/privacy">política de privacidade</Link> (em inglês).
        </>
      ),
    },
    {
      q: "Quais apps são suportados?",
      a: "Qualquer app web público que seja seu ou que você tenha permissão para testar, na Vercel, Netlify, Replit, Lovable ou em qualquer lugar. Endereços locais (localhost) e redes privadas não podem ser testados pelo site; use o stillworks para isso.",
    },
    {
      q: "Ele testa login ou checkout?",
      a: "O agente usa toda tela pública que consegue alcançar, incluindo cadastro, login, carrinho e checkout, até o ponto em que dados seriam enviados. No teste que você mesmo roda, com uma conta de teste, ele também entra e usa a área com login. O monitor diário cobre só a parte pública por enquanto, porque não salvamos senhas. Ainda não conclui uma compra: isso está no roadmap.",
    },
    {
      q: "A Pearcrow corrige os bugs para mim?",
      a: "Não diretamente. O relatório e o e-mail de alerta são escritos para o seu próprio agente corrigir: cada problema vem com a evidência, os passos para reproduzir e um prompt para colar no Claude Code, no Cursor ou no Lovable. Depois você roda o teste de novo pelo relatório para confirmar. A Pearcrow abrir o pull request sozinha está no roadmap.",
    },
    {
      q: "A Pearcrow verifica segurança?",
      a: "Ela procura erros comuns em apps feitos com IA: chaves secretas expostas no navegador, .env e .git públicos, API que confia em qualquer site, cookies de sessão sem proteção, headers de segurança ausentes e código-fonte publicado. O teste grátis aponta. Ela ainda não testa se um usuário abre os dados de outro, e não é uma auditoria completa de segurança.",
    },
    {
      q: "Eu faço apps para clientes. A Pearcrow serve para agências e freelancers?",
      a: `Serve. Rode o teste grátis em cada app de cliente antes de entregar. O plano grátis monitora um app por e-mail. Precisa monitorar muitos sites de clientes? Escreva para ${SUPPORT_EMAIL} e diga quantos.`,
    },
    {
      q: "Quanto custa?",
      a: `Hoje, nada. O teste, o relatório completo e o monitoramento diário de um app são grátis, sem cartão. O Pro, com preço previsto de ${PRO_PRICE}/mês, vai trazer teste de hora em hora, a área com login, histórico e alertas no Slack e por webhook. Ainda não está à venda.`,
    },
  ] as FaqItem[],
  final: {
    title: "Saiba que quebrou antes do seu usuário.",
    text: "Cole a URL do seu app. O primeiro relatório sai em um a dois minutos, e nele você liga o teste diário. Grátis, sem cartão, e nada muda no seu app.",
    submit: "Assinar o Plano Fundador",
    terms: ` a partir do dia em que você assina. Cancele sozinho quando quiser; a primeira mensalidade é reembolsável a pedido em até ${R} dias.`,
    checkTitle: "Quer pagar agora?",
    checkText: "O Plano Fundador verifica suas páginas públicas todo dia, te avisa por e-mail só quando algo novo quebra e trava seu preço para o que vem.",
    signupLead: "Quer testar o cadastro também?",
    signupLink: "Fazer o teste de cadastro",
  },
};

export const HOME_COPY: Record<Locale, HomeCopy> = { en, pt };
