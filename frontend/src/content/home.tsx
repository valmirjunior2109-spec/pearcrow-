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
  STILLWORKS_URL,
} from "@/lib/founding";
import type { Locale } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/lib/site";

/**
 * Os textos da home nos dois idiomas. A estrutura (seções, ícones, componentes) fica em components/home/HomePage.tsx;
 * aqui só o que se lê.
 *
 * Posicionamento (2026-12-17, docs/marca/posicionamento.md): o stillworks vem na frente, como o loop de verificação open
 * source para agentes de IA (Node.js/TypeScript). O Pearcrow Cloud (teste grátis, relatório de US$ 29 e Monitor de
 * US$ 19/mês, automáticos) é a versão sem terminal para o app publicado; o Pearcrow Agent é planejado.
 *
 * Regra de honestidade: "disponível" só o que roda hoje neste repositório:
 *   - o teste grátis das páginas públicas (lib/check/run.ts), com o relatório para o agente e o "testar de novo";
 *   - o teste de cadastro (lib/check/signup.ts, beta), só depois da meta tag de verificação (lib/server/signup-verify.ts);
 *   - o Monitor diário das páginas públicas (lib/server/monitors.ts), pago;
 *   - o stillworks (CLI e servidor MCP, open source).
 * O pago é o Pearcrow Monitor (US$ 19/mês, automático, sem trabalho manual): o monitor diário das páginas públicas.
 * A checagem de falhas comuns de segurança roda no teste e no Monitor (lib/check/security.ts); a correção no GitHub é do
 * plano (lib/server/fix.ts). Login e checkout automáticos, monitoramento contínuo de jornadas e o teste de permissões com
 * dois usuários estão em desenvolvimento.
 * Nada de depoimento, número de clientes, estatística ou certificação. A tela do hero é uma ilustração e diz isso.
 */

const R = FOUNDING_TERMS.refundDays;

const en = {
  meta: {
    title: "Is your AI-built app broken or exposed? Find out now.",
    description:
      "Pearcrow tests your app in a real browser, finds broken pages, JavaScript errors, failed requests and common security mistakes, and gives you the evidence to fix them, ready for your coding agent. Free check, no sign-up.",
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
    h1: "Is your AI-built app broken or exposed? Find out now.",
    // o trecho do h1 que ganha o marca-texto amarelo
    h1Mark: "Find out now.",
    sub: "An AI agent uses your app like a customer would: it opens screens, clicks buttons and fills in fields. It finds what really breaks, and common security mistakes, before they turn into refunds. You get the evidence to fix them, or Pearcrow fixes them on your GitHub.",
    description: "",
    commandLabel: "While you build · stillworks, free and open source",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Copy it from the box",
    github: "Star stillworks on GitHub",
    noTerminal: "Paste your app's URL. The result takes one to two minutes.",
    ctaPrimary: "Test your app for free",
    planLead: "Want it watched every day, without testing first?",
    planLink: "Founding plan, US$ 19/month",
    previewCaption: "What the check gives you. Illustration: the app and its results are a made-up example.",
    ctaSecondary: "See how it works",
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
    reportText: "2 new problems, with the failing request, screenshots and a prompt for your coding agent",
    reportAction: "Copy for Claude Code",
  },
  problem: {
    eyebrow: "The problem",
    title: "The build passed. The app is still broken, or wide open.",
    items: [
      {
        title: "Your agent says it's done",
        text: "Cursor, Claude Code or Lovable finish the task and the code compiles. Nobody opened the app to see if the page actually works.",
      },
      {
        title: "It breaks after the deploy",
        text: "A missing environment variable, a 404 on a linked page, a request that returns 401 in production. It worked on your machine.",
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
        text: "The same engine on your deployed app, with no terminal: a free summary in two minutes, the full report for US$ 29, and the Monitor, which checks every day and emails you when something new breaks (US$ 19/month).",
        cta: "Check my app free",
      },
    ],
  },
  how: {
    eyebrow: "How it works",
    title: "From your URL to the fix, in four steps.",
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
        title: "You see the result right away",
        text: "Free: how many problems, what kind, and the most serious one in full. For US$ 29, the full report: every problem with the failing request, the error and steps to reproduce, ready to paste into Claude Code or Cursor, plus re-checks.",
      },
      {
        title: "Fix it, or let Pearcrow fix it",
        text: "Paste the prompt from the full report into Claude Code, Cursor or Lovable. Or, on the US$ 19/month plan, connect GitHub: Pearcrow fixes the code, opens a pull request and merges it when your checks pass. Security fixes wait for your review.",
      },
    ],
    today: "Covers the public part of your app and, with a test account, the area behind the login. It never sends or changes data, so it stops before finishing a purchase.",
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
        text: "A free real-browser check of your public pages, on desktop and phone, including common security mistakes like exposed secret keys. The full report adds every problem with evidence, steps to reproduce and the prompt for your coding agent.",
      },
      {
        name: "Pearcrow Monitor",
        status: "In the founding plan",
        text: "The same check every day on your live app, with an email only when something new breaks. Available today for founding plan subscribers.",
      },
      {
        name: "Pearcrow Cloud",
        status: "In development",
        text: "Purchases and sign-ups tested to the end, in your test environment, each run compared with the last version that worked, plus a permission test with two users, to see if one can open the other's data.",
      },
      {
        name: "Pearcrow Workbench",
        status: "Planned",
        text: "One workspace for all your apps: every check, report and journey, the history of what broke and when, and your team in the same place.",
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
    title: "Test free. Pay for one report, or lock the founding price.",
    sub: "Fully automatic, paid through Stripe. The free check shows what's wrong; the full report shows how to fix it; the founding plan watches your app every day and locks your price for what's next.",
    free: {
      name: "Free",
      price: "$0",
      tagline: "A check of your public pages, when you ask",
      items: [
        "Real-browser check of your public pages, on desktop and phone",
        "Common security mistakes: exposed secret keys, private files left public, missing protections",
        "A summary: how many problems, what kind, and the most serious one in full",
        "Share or delete any report",
        `Up to ${CHECK_LIMIT_PER_HOUR} checks per hour`,
      ],
      note: "No sign-up needed to run a check.",
      cta: "Run a free check",
      paidTitle: "Full report · US$ 29, one-time",
      paidText: "Every problem with evidence and steps to reproduce, the prompt for your coding agent, every page we opened, and re-checks to confirm your fixes. Unlocked right on the report, refundable on request within 14 days.",
    },
    founding: {
      name: "Founding plan",
      badge: `US$ 19 until ${FOUNDING_PRICE_ENDS.en}, then ${FOUNDING_NEXT_PRICE}`,
      tagline: "AI fixes merged on your GitHub, plus daily monitoring. The roadmap comes at the same price as it launches.",
      first: `No test needed to subscribe. After paying, run the free check, then use "Fix it on GitHub" on the report (with your subscription email) or turn on daily monitoring. Your first payment is refundable on request within ${R} days.`,
      perksTitle: "If you subscribe, from day one:",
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
      a: "A way to know your AI-built app broke before your users do. It opens your deployed app in a real browser and reports crashes, failed requests and broken pages with the evidence: for free, with a paid full report that your coding agent can act on. It's built for apps made with Claude Code, Cursor, Lovable, Replit, Bolt and v0. It isn't a social media or publishing tool.",
    },
    {
      q: "Does Pearcrow need access to my code or repository?",
      a: "Not for the check. Pearcrow tests the deployed app through its URL, the way a visitor would, and never reads your source code for that. Only if you subscribe to the US$ 19/month plan and ask for a fix, you install the Pearcrow GitHub App on the repositories you choose. Nothing in your code changes before you pay, every change arrives as a pull request, and it's merged only when your repository's checks pass (security fixes always wait for you to merge). You can remove the app from GitHub anytime.",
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
      a: "The agent uses every public screen it can reach, sign-up, login, cart and checkout included, up to the point where data would be sent. With a test account, it also signs in and uses the area behind the login. It doesn't complete a purchase yet: that's on the roadmap.",
    },
    {
      q: "Does Pearcrow fix bugs for me?",
      a: "Yes, on the US$ 19/month plan, after your first 30 days: connect GitHub and Pearcrow fixes the code and opens a pull request. It merges when your checks pass, except security fixes, which wait for you. Without the plan, the full report is written so your own coding agent can fix it.",
    },
    {
      q: "Does Pearcrow check security?",
      a: "It looks for common mistakes in AI-built apps: secret keys exposed in the browser, .env and .git left public, an API that trusts any website, session cookies without protection, missing security headers and published source code. The free check points them out; Pearcrow fixes them on the plan. It doesn't test whether one user can open another's data yet, and it isn't a full security audit.",
    },
    {
      q: "I build apps for clients. Does Pearcrow work for agencies and freelancers?",
      a: `Yes. Run the free check on each client app before you hand it over, and unlock the full report for the ones with problems. Need to check many client sites? Email ${SUPPORT_EMAIL} and tell us how many.`,
    },
    {
      q: "What does it cost?",
      a: `The agent is free. If it finds one problem, the report is free in full. If it finds two or more, you see how many, what kind, and the most serious one in full. The full report, with every problem, the evidence, the agent prompt and re-checks, is US$ 29, one-time. The founding plan is US$ 19/month: daily monitoring of your public pages today, and Cloud journeys at the same price when they launch; you can subscribe without testing first and cancel yourself anytime at /billing. Payments are refundable on request within ${R} days.`,
    },
  ] as FaqItem[],
  final: {
    title: "Find out what's broken before your users do.",
    text: "Paste your app's URL. In one to two minutes you'll know what breaks when someone uses your app. Free, no sign-up, and nothing changes in your app.",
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
    title: "Seu app feito com IA quebrou ou está exposto? Descubra agora.",
    description:
      "A Pearcrow testa seu app num navegador real, encontra páginas quebradas, erros de JavaScript, requisições com falha e erros comuns de segurança, e te dá a evidência para corrigir, pronta para o seu agente de IA. Teste grátis, sem cadastro.",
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
    h1: "Seu app feito com IA quebrou ou está exposto? Descubra agora.",
    h1Mark: "Descubra agora.",
    sub: "Um agente de IA usa seu app como um cliente usaria: abre telas, clica nos botões e preenche campos. Ele acha o que quebra de verdade, e falhas comuns de segurança, antes que virem reembolso. Você recebe a evidência para corrigir, ou a Pearcrow corrige no seu GitHub.",
    description: "",
    commandLabel: "Enquanto você constrói · stillworks, grátis e open source",
    copy: "Copiar",
    copied: "Copiado",
    copyFailed: "Copie da caixa",
    github: "Dar estrela no stillworks no GitHub",
    noTerminal: "Cole a URL do seu app. O resultado sai em um a dois minutos.",
    ctaPrimary: "Testar meu app grátis",
    planLead: "Quer o app vigiado todo dia, sem testar antes?",
    planLink: "Plano Fundador, US$ 19/mês",
    previewCaption: "O que o teste te entrega. Ilustração: o app e os resultados são um exemplo inventado.",
    ctaSecondary: "Veja como funciona",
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
    reportText: "2 problemas novos, com a requisição que falhou, prints e um prompt para o seu agente de código",
    reportAction: "Copiar para o Claude Code",
  },
  problem: {
    eyebrow: "O problema",
    title: "O build passou. O app continua quebrado, ou escancarado.",
    items: [
      {
        title: "O agente diz que terminou",
        text: "O Cursor, o Claude Code ou o Lovable terminam a tarefa e o código compila. Ninguém abriu o app para ver se a página funciona de verdade.",
      },
      {
        title: "Quebra depois do deploy",
        text: "Uma variável de ambiente que faltou, um 404 numa página com link, uma requisição que dá 401 em produção. Na sua máquina funcionava.",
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
        text: "O mesmo motor no seu app publicado, sem terminal: resumo grátis em dois minutos, relatório completo por R$ 149 e o Monitor, que verifica todo dia e te avisa por e-mail quando algo novo quebra (US$ 19/mês).",
        cta: "Testar meu app grátis",
      },
    ],
  },
  how: {
    eyebrow: "Como funciona",
    title: "Da sua URL à correção, em quatro passos.",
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
        title: "Você vê o resultado na hora",
        text: "Grátis: quantos problemas, de que tipo e o mais grave inteiro. Por R$ 149, o relatório completo: todos os problemas com a requisição que falhou, o erro e os passos para reproduzir, prontos para colar no Claude Code ou no Cursor, e o reteste.",
      },
      {
        title: "Corrija, ou deixe a Pearcrow corrigir",
        text: "Cole o prompt do relatório completo no Claude Code, no Cursor ou no Lovable. Ou, no plano de US$ 19/mês, conecte o GitHub: a Pearcrow corrige o código, abre um pull request e faz o merge quando os seus checks passarem. Correções de segurança esperam a sua revisão.",
      },
    ],
    today: "Cobre a parte pública do seu app e, com uma conta de teste, a área com login. Nunca envia nem muda dados, então para antes de concluir uma compra.",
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
        text: "Um teste grátis das suas páginas públicas num navegador real, no computador e no celular, incluindo erros comuns de segurança, como chaves secretas expostas. O relatório completo traz todos os problemas com evidência, passos para reproduzir e o prompt para o seu agente de IA.",
      },
      {
        name: "Pearcrow Monitor",
        status: "No Plano Fundador",
        text: "O mesmo teste todo dia no seu app no ar, com e-mail só quando algo novo quebra. Disponível hoje para quem assina o Plano Fundador.",
      },
      {
        name: "Pearcrow Cloud",
        status: "Em desenvolvimento",
        text: "Compras e cadastros testados até o fim, no seu ambiente de testes, cada execução comparada com a última versão que funcionava, e um teste de permissões com dois usuários, para ver se um abre os dados do outro.",
      },
      {
        name: "Pearcrow Workbench",
        status: "Planejado",
        text: "Um espaço de trabalho para todos os seus apps: cada teste, relatório e jornada, o histórico do que quebrou e quando, e seu time no mesmo lugar.",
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
    title: "Teste grátis. Pague um relatório, ou trave o preço de fundador.",
    sub: "Tudo automático, pago pelo Stripe. O teste grátis mostra o que está errado; o relatório completo mostra como corrigir; o Plano Fundador vigia seu app todo dia e trava seu preço para o que vem.",
    free: {
      name: "Grátis",
      price: "US$ 0",
      tagline: "Um teste das suas páginas públicas, quando você pede",
      items: [
        "Teste das páginas públicas num navegador real, no desktop e no celular",
        "Erros comuns de segurança: chaves secretas expostas, arquivos privados públicos, proteções ausentes",
        "Um resumo: quantos problemas, de que tipo e o mais grave inteiro",
        "Compartilhe ou apague qualquer relatório",
        `Até ${CHECK_LIMIT_PER_HOUR} testes por hora`,
      ],
      note: "Não precisa de cadastro para testar.",
      cta: "Fazer um teste grátis",
      paidTitle: "Relatório completo · R$ 149, pagamento único",
      paidText: "Todos os problemas com evidência e passos para reproduzir, o prompt para o seu agente de IA, todas as páginas que abrimos e o reteste para confirmar as correções. Desbloqueia no próprio relatório, reembolsável a pedido em até 14 dias.",
    },
    founding: {
      name: "Plano Fundador",
      badge: `US$ 19 até ${FOUNDING_PRICE_ENDS.pt}, depois ${FOUNDING_NEXT_PRICE}`,
      tagline: "Correções com IA com merge no seu GitHub, mais o monitoramento diário. O roadmap entra no mesmo preço conforme for lançando.",
      first: `Não precisa testar antes de assinar. Depois de pagar, faça o teste grátis e use "Corrigir no GitHub" no relatório (com o e-mail da assinatura) ou ligue o monitor diário. A primeira mensalidade é reembolsável a pedido em até ${R} dias.`,
      perksTitle: "Se você assinar, desde o primeiro dia:",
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
      a: "Um jeito de saber que seu app feito com IA quebrou antes dos seus usuários. Ela abre seu app publicado num navegador real e mostra erros, requisições com falha e páginas quebradas, com a evidência: de graça, com um relatório completo pago que seu agente de IA consegue usar. É feita para apps criados com Claude Code, Cursor, Lovable, Replit, Bolt e v0. Não é uma ferramenta de redes sociais nem de publicação.",
    },
    {
      q: "A Pearcrow precisa de acesso ao meu código ou repositório?",
      a: "Não para o teste. A Pearcrow testa o app publicado pela URL, como um visitante faria, e não lê seu código-fonte para isso. Só se você assinar o plano de US$ 19/mês e pedir uma correção, você instala o GitHub App da Pearcrow nos repositórios que escolher. Nada muda no seu código antes do pagamento, toda mudança chega como pull request, e o merge só acontece quando os checks do repositório passam (nas correções de segurança, o merge é sempre seu). Dá para remover o app do GitHub quando quiser.",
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
      a: "O agente usa toda tela pública que consegue alcançar, incluindo cadastro, login, carrinho e checkout, até o ponto em que dados seriam enviados. Com uma conta de teste, ele também entra e usa a área com login. Ainda não conclui uma compra: isso está no roadmap.",
    },
    {
      q: "A Pearcrow corrige os bugs para mim?",
      a: "Sim, no plano de US$ 19/mês, depois dos primeiros 30 dias: conecte o GitHub e a Pearcrow corrige o código e abre um pull request. O merge acontece quando os seus checks passam, menos nas correções de segurança, que esperam você. Sem o plano, o relatório completo é escrito para o seu próprio agente corrigir.",
    },
    {
      q: "A Pearcrow verifica segurança?",
      a: "Ela procura erros comuns em apps feitos com IA: chaves secretas expostas no navegador, .env e .git públicos, API que confia em qualquer site, cookies de sessão sem proteção, headers de segurança ausentes e código-fonte publicado. O teste grátis aponta; a Pearcrow corrige no plano. Ela ainda não testa se um usuário abre os dados de outro, e não é uma auditoria completa de segurança.",
    },
    {
      q: "Eu faço apps para clientes. A Pearcrow serve para agências e freelancers?",
      a: `Serve. Rode o teste grátis em cada app de cliente antes de entregar e desbloqueie o relatório completo dos que tiverem problemas. Precisa verificar muitos sites de clientes? Escreva para ${SUPPORT_EMAIL} e diga quantos.`,
    },
    {
      q: "Quanto custa?",
      a: `O agente é grátis. Se ele achar um problema só, o relatório sai inteiro de graça. Se achar dois ou mais, você vê quantos são, de que tipo e o mais grave inteiro. O relatório completo, com todos os problemas, a evidência, o prompt para o agente e o reteste, custa R$ 149, pagamento único. O Plano Fundador custa US$ 19/mês: monitoramento diário das páginas públicas hoje, e as jornadas do Cloud no mesmo preço quando lançarem; dá para assinar sem testar antes e cancelar sozinho quando quiser em /pt/billing. Os pagamentos são reembolsáveis a pedido em até ${R} dias.`,
    },
  ] as FaqItem[],
  final: {
    title: "Descubra o que quebrou antes do seu usuário.",
    text: "Cole a URL do seu app. Em um a dois minutos você sabe o que quebra quando alguém usa seu app. Grátis, sem cadastro, e nada muda no seu app.",
    submit: "Assinar o Plano Fundador",
    terms: ` a partir do dia em que você assina. Cancele sozinho quando quiser; a primeira mensalidade é reembolsável a pedido em até ${R} dias.`,
    checkTitle: "Quer pagar agora?",
    checkText: "O Plano Fundador verifica suas páginas públicas todo dia, te avisa por e-mail só quando algo novo quebra e trava seu preço para o que vem.",
    signupLead: "Quer testar o cadastro também?",
    signupLink: "Fazer o teste de cadastro",
  },
};

export const HOME_COPY: Record<Locale, HomeCopy> = { en, pt };
