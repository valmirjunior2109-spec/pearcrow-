import Link from "next/link";
import type { ReactNode } from "react";
import type { FaqItem } from "@/components/FaqList";
import {
  BILLING_PATH,
  FOUNDING_DEADLINE_NOTE,
  FOUNDING_DEADLINE_NOTE_PT,
  FOUNDING_HOW_STEPS,
  FOUNDING_HOW_STEPS_PT,
  FOUNDING_PERKS_LAUNCH,
  FOUNDING_PERKS_LAUNCH_PT,
  FOUNDING_PERKS_NOW,
  FOUNDING_PERKS_NOW_PT,
  FOUNDING_PRICE_WHY,
  FOUNDING_PRICE_WHY_PT,
  FOUNDING_PRICE_WHY_TITLE,
  FOUNDING_PRICE_WHY_TITLE_PT,
  FOUNDING_TERMS,
} from "@/lib/founding";
import type { Locale } from "@/lib/i18n";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

/**
 * Os textos da página do Pearcrow Monitor (/founding e /pt/founding; o endereço ficou o mesmo dos Founding Customers).
 * Desde 2026-12-17 a assinatura é 100% automática:
 *   1. a pessoa faz o teste grátis e liga o monitor no relatório (ou assina aqui e liga depois, com o mesmo e-mail);
 *   2. o Stripe cobra, o webhook liga o monitor, o agendamento diário roda o teste e manda e-mail quando algo novo quebra;
 *   3. a pessoa cancela sozinha pelo portal do Stripe (/billing). Ninguém faz nada à mão.
 */

const R = FOUNDING_TERMS.refundDays;

const en = {
  meta: {
    title: "Pearcrow Monitor: your app checked every day, automatically",
    description: "Know your app broke before your users do. Pearcrow checks your public pages every day and emails you only when something new breaks. US$ 19/month, cancel anytime.",
  },
  hero: {
    eyebrow: "Pearcrow Monitor",
    title: "Know your app broke before your users do.",
    sub: "Pearcrow checks your app's public pages every day and emails you only when something NEW breaks. Fully automatic: no calls, no setup, no terminal.",
    primary: "Turn on daily monitoring",
    terms: ` starting today. Cancel yourself anytime; your first payment is refundable on request within ${R} days.`,
    subscribeLead: "Not sure yet?",
    subscribeLink: "Run the free check first",
  },
  problem: {
    title: "The problem isn't writing code. It's knowing it still works.",
    p1: "AI tools make building apps fast. But a change can compile, pass lint and tests, and still break a page, a script or a link.",
    p2: "For solo founders and small teams, there's no QA team to look at every page after every change.",
    p3: "In the end, the person who finds the problem is your user.",
  },
  how: {
    title: "How it works.",
    steps: [...FOUNDING_HOW_STEPS] as string[],
    questionsTitle: "Questions before you subscribe?",
    questionsText: "Email us and we'll answer.",
    email: SUPPORT_EMAIL,
  },
  plan: {
    title: "The plan.",
    lead: `One price, up to 3 apps monitored with the same email. You pay from the day you subscribe. ${FOUNDING_DEADLINE_NOTE}`,
    nowTitle: "From the day you subscribe",
    whyTitle: FOUNDING_PRICE_WHY_TITLE,
    why: [...FOUNDING_PRICE_WHY] as string[],
    nowItems: [...FOUNDING_PERKS_NOW] as string[],
    launchTitle: "In development, same price",
    launchItems: [...FOUNDING_PERKS_LAUNCH] as string[],
    per: "starting today",
    subscribe: "Turn on daily monitoring",
    note: `Cancel yourself anytime at ${BILLING_PATH}. Your first payment is refundable on request within ${R} days.`,
    notYet: "What it covers today: your public screens, used by the agent without sending or changing data. The area behind the login is covered by the free check, with a test account, but not by the daily monitor yet.",
  },
  who: {
    title: "Who it's for.",
    items: ["Solo founders", "Technical SaaS founders", "Independent developers", "Small teams", "People building with Lovable, Bolt or v0", "People who don't use a terminal or CI"],
  },
  founder: {
    photoAlt: `Valmir, founder of ${SITE_NAME}`,
    title: "Who built it.",
    p1: "I'm Valmir, a solo founder in Salvador, Brazil. I build with the same AI tools you do, and I learned the hard way that “done” doesn't always mean “working”.",
    p2: `${SITE_NAME} runs on its own: the check, the daily runs, the alerts and the billing. You don't wait for anyone.`,
    sign: `Valmir, founder of ${SITE_NAME}`,
  },
  terms: {
    title: "The details",
    step1: (
      <>
        <strong>The monitor turns on by itself</strong> after payment when you subscribe from a report. If you subscribe here, run the free check and turn on the monitor with the same email.
      </>
    ) as ReactNode,
    step2a: "The plan:",
    step2b: ", charged today and then every month, for up to 3 apps monitored with the same email.",
    step3: (
      <>
        <strong>Cancel yourself anytime</strong> at <Link href={BILLING_PATH}>{BILLING_PATH}</Link>. Your first payment is refundable on request within {R} days.
      </>
    ) as ReactNode,
    full: "Full terms",
  },
  faqTitle: "Questions",
  faq: [
    { q: "Is there a free trial?", a: `The check itself is free: run it and you'll see exactly what the monitor looks at. The monitor is paid, and your first payment is refundable on request within ${R} days.` },
    { q: "Do I need to talk to anyone?", a: "No. You run the check, turn on the monitor, pay by card and you're done. Alerts arrive by email." },
    { q: "What does it check?", a: "The agent uses your public screens and also looks for pages that fail to load, HTTPS, JavaScript and console errors, failed requests, broken links, the mobile layout, speed and common security mistakes, like exposed secret keys. Every day it compares the result with the day before and emails you only about what's new." },
    {
      q: "Why pay US$ 19 if Pearcrow is still early?",
      a: `Today it already replaces opening every page on desktop and phone after each deploy, for up to 3 apps (under US$ 6.50 each). Subscribing now locks your price: it stays US$ 19 while you stay subscribed, including login flows and more frequent checks when they launch. If it isn't worth it, your first payment is refundable on request within ${R} days.`,
    },
    { q: "When am I charged?", a: `On the day you subscribe, then monthly. Cancel yourself anytime at ${BILLING_PATH}; your first payment is refundable on request within ${R} days.` },
    { q: "How do I cancel?", a: `Go to ${BILLING_PATH}, enter your email and open the link we send you. Cancel in two clicks. Your monitors keep running until the end of the period you paid for.` },
    {
      q: "Does it check sign-up, login or checkout?",
      a: (
        <>
          The monitor uses the public screens, sign-up, login and checkout included, up to the point where data would be sent. To test behind the login, run the <Link href="/check">free check</Link> with a test account; in the daily monitor, that part is in development and will be included at the same price.
        </>
      ),
    },
    { q: "Does Pearcrow fix code?", a: "Yes, after your first 30 days on the plan. Connect GitHub and Pearcrow fixes the problems from your report and opens a pull request. It merges when your checks pass, except security fixes, which wait for you." },
    { q: "Does Pearcrow check security?", a: "Yes, common mistakes: exposed secret keys, private files left public, an API that trusts any website, unprotected session cookies, missing security headers and published source code. It isn't a full security audit, and it doesn't test yet whether one user can open another's data." },
  ] as FaqItem[],
  final: {
    title: "Ship with more confidence.",
    primary: "Turn on daily monitoring",
    check: "Or run the free check of your public pages",
  },
};

export type FoundingCopy = typeof en;

const pt: FoundingCopy = {
  meta: {
    title: "Pearcrow Monitor: seu app verificado todo dia, automaticamente",
    description: "Saiba que seu app quebrou antes dos seus usuários. A Pearcrow verifica suas páginas públicas todo dia e te avisa por e-mail só quando algo novo quebra. US$ 19/mês, cancele quando quiser.",
  },
  hero: {
    eyebrow: "Pearcrow Monitor",
    title: "Saiba que seu app quebrou antes dos seus usuários.",
    sub: "A Pearcrow verifica as páginas públicas do seu app todo dia e te avisa por e-mail só quando algo NOVO quebra. Tudo automático: sem call, sem configuração, sem terminal.",
    primary: "Ligar o monitor diário",
    terms: ` a partir de hoje. Cancele sozinho quando quiser; a primeira mensalidade é reembolsável a pedido em até ${R} dias.`,
    subscribeLead: "Ainda em dúvida?",
    subscribeLink: "Faça o teste grátis antes",
  },
  problem: {
    title: "O problema não é escrever código. É saber se ele continua funcionando.",
    p1: "Ferramentas de IA aceleram a criação de apps. Mas uma mudança pode compilar, passar no lint e nos testes, e ainda quebrar uma página, um script ou um link.",
    p2: "Para fundadores solo e times pequenos, não existe um time de QA para olhar cada página depois de cada mudança.",
    p3: "No fim, quem descobre o problema é o usuário.",
  },
  how: {
    title: "Como funciona.",
    steps: [...FOUNDING_HOW_STEPS_PT] as string[],
    questionsTitle: "Dúvidas antes de assinar?",
    questionsText: "Mande um e-mail que a gente responde.",
    email: SUPPORT_EMAIL,
  },
  plan: {
    title: "O plano.",
    lead: `Um preço, até 3 apps monitorados com o mesmo e-mail. Você paga a partir do dia em que assina. ${FOUNDING_DEADLINE_NOTE_PT}`,
    nowTitle: "A partir do dia em que você assina",
    whyTitle: FOUNDING_PRICE_WHY_TITLE_PT,
    why: [...FOUNDING_PRICE_WHY_PT] as string[],
    nowItems: [...FOUNDING_PERKS_NOW_PT] as string[],
    launchTitle: "Em desenvolvimento, mesmo preço",
    launchItems: [...FOUNDING_PERKS_LAUNCH_PT] as string[],
    per: "a partir de hoje",
    subscribe: "Ligar o monitor diário",
    note: `Cancele sozinho quando quiser em ${BILLING_PATH}. A primeira mensalidade é reembolsável a pedido em até ${R} dias.`,
    notYet: "O que cobre hoje: as suas telas públicas, usadas pelo agente sem enviar nem mudar dados. A área com login entra no teste grátis, com uma conta de teste, mas ainda não no monitor diário.",
  },
  who: {
    title: "Para quem é.",
    items: ["Fundadores solo", "Fundadores técnicos de SaaS", "Devs independentes", "Times pequenos", "Quem usa Lovable, Bolt ou v0", "Quem não usa terminal nem CI"],
  },
  founder: {
    photoAlt: `Valmir, fundador da ${SITE_NAME}`,
    title: "Quem construiu.",
    p1: "Sou o Valmir, fundador solo em Salvador. Construo com as mesmas ferramentas de IA que você e aprendi do jeito difícil que “pronto” nem sempre quer dizer “funcionando”.",
    p2: `A ${SITE_NAME} roda sozinha: o teste, as verificações diárias, os alertas e a cobrança. Você não espera ninguém.`,
    sign: `Valmir, fundador da ${SITE_NAME}`,
  },
  terms: {
    title: "Os detalhes",
    step1: (
      <>
        <strong>O monitor liga sozinho</strong> depois do pagamento quando você assina a partir de um relatório. Se assinar aqui, faça o teste grátis e ligue o monitor com o mesmo e-mail.
      </>
    ) as ReactNode,
    step2a: "O plano:",
    step2b: ", cobrado hoje e depois todo mês, para até 3 apps monitorados com o mesmo e-mail.",
    step3: (
      <>
        <strong>Cancele sozinho quando quiser</strong> em <Link href={`/pt${BILLING_PATH}`}>{BILLING_PATH}</Link>. A primeira mensalidade é reembolsável a pedido em até {R} dias.
      </>
    ) as ReactNode,
    full: "Termos completos (em inglês)",
  },
  faqTitle: "Dúvidas",
  faq: [
    { q: "Tem período grátis?", a: `O teste em si é grátis: faça e veja exatamente o que o monitor olha. O monitor é pago, e a primeira mensalidade é reembolsável a pedido em até ${R} dias.` },
    { q: "Preciso falar com alguém?", a: "Não. Você faz o teste, liga o monitor, paga no cartão e pronto. Os alertas chegam por e-mail." },
    { q: "O que ele verifica?", a: "O agente usa as suas telas públicas e também procura páginas que não carregam, HTTPS, erros de JavaScript e do console, requisições que falham, links quebrados, o layout no celular, a velocidade e erros comuns de segurança, como chaves secretas expostas. Todo dia ele compara com o dia anterior e te avisa só do que é novo." },
    {
      q: "Por que pagar US$ 19 se a Pearcrow ainda está no começo?",
      a: `Hoje ela já substitui abrir cada página no computador e no celular depois de cada deploy, para até 3 apps (menos de US$ 6,50 cada). Quem assina agora trava o preço: fica em US$ 19 enquanto seguir assinando, inclusive quando entrarem os fluxos com login e as verificações mais frequentes. Se não valer a pena, a primeira mensalidade é reembolsável a pedido em até ${R} dias.`,
    },
    { q: "Quando eu sou cobrado?", a: `No dia em que você assina, e depois todo mês. Cancele sozinho quando quiser em ${BILLING_PATH}; a primeira mensalidade é reembolsável a pedido em até ${R} dias.` },
    { q: "Como eu cancelo?", a: `Entre em ${BILLING_PATH}, digite seu e-mail e abra o link que mandamos. Cancela em dois cliques. Os monitores seguem até o fim do período já pago.` },
    {
      q: "Ele verifica cadastro, login ou checkout?",
      a: (
        <>
          O monitor usa as telas públicas, incluindo cadastro, login e checkout, até o ponto em que dados seriam enviados. Para testar a área com login, faça o <Link href="/pt/check">teste grátis</Link> com uma conta de teste; no monitor diário, essa parte está em desenvolvimento e entra no mesmo preço.
        </>
      ),
    },
    { q: "A Pearcrow corrige código?", a: "Sim, depois dos primeiros 30 dias no plano. Conecte o GitHub e a Pearcrow corrige os problemas do relatório e abre um pull request. O merge acontece quando os seus checks passam, menos nas correções de segurança, que esperam você." },
    { q: "A Pearcrow verifica segurança?", a: "Sim, os erros comuns: chaves secretas expostas, arquivos privados públicos, API que confia em qualquer site, cookies de sessão sem proteção, headers de segurança ausentes e código-fonte publicado. Não é uma auditoria completa, e ainda não testa se um usuário abre os dados de outro." },
  ],
  final: {
    title: "Publique com mais confiança.",
    primary: "Ligar o monitor diário",
    check: "Ou faça o teste grátis das suas páginas públicas",
  },
};

export const FOUNDING_COPY: Record<Locale, FoundingCopy> = { en, pt };
