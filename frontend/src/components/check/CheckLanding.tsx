import { REPORT_UNLOCK_PRICES } from "@/lib/check/price";
import Link from "next/link";
import type { ReactNode } from "react";
import { Bot, Bug, EyeOff, FileWarning, Globe, KeyRound, Link2, MonitorSmartphone, MousePointerClick, Route, Share2, ShieldCheck, Timer, Trash2, Unplug } from "lucide-react";
import { CheckForm } from "@/components/check/CheckForm";
import { CheckStatsLine } from "@/components/check/CheckStatsLine";
import { FaqList, type FaqItem } from "@/components/FaqList";
import { WaitlistTracker } from "@/components/waitlist/WaitlistTracker";
import { buttonClasses } from "@/components/ui/Button";
import { CHECK_LIMIT_PER_HOUR } from "@/lib/check/types";
import { FOUNDING_PATH, MONITOR_ON_SALE } from "@/lib/founding";
import { HTML_LANG, localePath, type Locale } from "@/lib/i18n";
import { PLATFORMS } from "@/lib/platforms";
import { SITE_NAME } from "@/lib/site";
import { Swoosh } from "@/components/ui/Swoosh";

/** A página do teste grátis (/check e /pt/check): a estrutura é a mesma, os textos mudam com o idioma. */

const WHAT_ICONS = [Bot, Globe, Bug, Unplug, Route, Link2, MonitorSmartphone, Timer, Share2, ShieldCheck, KeyRound];
const TRUST_ICONS = [MousePointerClick, ShieldCheck, EyeOff, Trash2];

const en = {
  meta: {
    title: "Free AI app checker: test your app in a real browser",
    description:
      "Paste the URL of an app you built with Lovable, Bolt, Cursor, Claude Code or v0. Pearcrow opens it in a real browser and finds JavaScript crashes, failed requests, broken links and pages that don't load. Free.",
  },
  eyebrow: "Pearcrow Check · Free · Report in 1 to 2 minutes",
  title: "Find out if your app broke before your users do.",
  sub: "Paste your app's URL. An AI agent uses it in a real browser, clicking and filling in like a customer, and lists crashes, failed requests, broken pages and common security mistakes.",
  submit: "Check my app",
  context: "The agent is free. Nothing is sent or changed in your app.",
  worksWith: "Works with apps built in",
  checkersFor: "Checkers for",
  whatEyebrow: "What we check",
  whatTitle: "The things that break first when AI writes the code",
  what: [
    { title: "It works when used", text: "The AI agent clicks buttons, opens menus and fills in fields on every public screen it reaches, and repeats what breaks to make sure." },
    { title: "The page loads", text: "No server errors, no blank screen, no “not found” page where your app should be." },
    { title: "No JavaScript crashes", text: "Uncaught errors that silently break buttons, forms and whole screens." },
    { title: "No failed requests", text: "API calls, Supabase queries and assets that return errors or never arrive." },
    { title: "Key pages open", text: "We follow your sign-up, login, pricing and dashboard links like a visitor would." },
    { title: "Internal links work", text: "Every internal link on the page, checked for 404s and server errors." },
    { title: "Works on a phone", text: "A real mobile viewport: does the page fit, or scroll sideways?" },
    { title: "Loads quickly", text: "How long the page takes to load in a real browser." },
    { title: "Link previews", text: "Title, description and share image for X, LinkedIn and Slack." },
    { title: "HTTPS", text: "Served securely, with no insecure resources." },
    { title: "Common security mistakes", text: "Exposed secret keys, .env or .git left public, unprotected session cookies and missing security headers." },
  ],
  trustEyebrow: "Your app, your check",
  trustTitle: "It looks. It never touches.",
  trustSub: "You're trusting us with something you made. Here's exactly what the check does, and what it will never do.",
  trust: [
    { title: "Read-only, like a visitor", text: "The agent uses your public screens the way a visitor would. What would create, change or delete something is stopped first." },
    { title: "Your account isn't saved", text: "We only sign in if you give us a test account, and we never store it. We never really send a form and skip links like log out or delete." },
    { title: "Private by link", text: "Your report has a long random address. It isn't listed anywhere, and search engines don't index it." },
    { title: "Delete it anytime", text: "From the browser you used, delete the report and its screenshots with one click." },
  ],
  fullTitle: "Want this check every day?",
  fullText: `The free check runs once. The ${SITE_NAME} Monitor runs it every day on your live app, automatically, and emails you only when something new breaks. US$ 19/month, cancel yourself anytime.`,
  founding: "See the Monitor",
  faqTitle: "Questions",
  faq: [
    {
      q: "What does the free check actually do?",
      a: "It opens your app's URL in a real Chromium browser on desktop and on a phone-sized screen, records JavaScript errors, console errors and failed network requests, opens up to three of your key pages (sign-up, login, pricing, dashboard), checks your internal links, and takes screenshots. For security, it reads the code your app already sends to every visitor looking for secret keys, checks whether /.env and /.git are public, repeats up to three read requests to your API as if from another website, and looks at headers, cookies and source maps. It never stores a key or a file it finds. Then an AI agent uses the app for up to a minute and a half: it goes through the screens, clicks buttons and fills in fields, and repeats whatever breaks in a clean tab. The browser measures what broke; the AI only chooses what to try. It takes one to two minutes.",
    },
    {
      q: "What's free, and what's paid?",
      a: `The check is free and shows the result right away: how many problems, what kind, and the most serious one in full. The full report, with every problem, the evidence, steps to reproduce, the prompt for your coding agent and re-checks after your fixes, is ${REPORT_UNLOCK_PRICES.en.label}, one-time, unlocked right on the report. If the check finds at most one problem, the report is free in full.`,
    },
    {
      q: "Will it change anything in my app?",
      a: "No. The agent clicks and fills in fields, but anything that would send or change data is stopped before leaving the browser, so no form is really sent. It only logs in with a test account you give it, never creates accounts and skips log out and delete.",
    },
    {
      q: "Which apps can I check?",
      a: `Any public URL: apps built with Claude Code, Lovable, Base44, Bolt, Replit, Cursor or v0, deployed on Vercel, Netlify or anywhere else. Only check apps you own or are allowed to test. Local addresses (localhost) and private networks can't be checked. You can run ${CHECK_LIMIT_PER_HOUR} checks per hour.`,
    },
    {
      q: "Who can see my report?",
      a: "Only people you give the link to. It's a long random address we don't publish, list or let search engines index. From the browser you used to run the check, you can delete the report and its screenshots at any time.",
    },
    {
      q: "Can I run this on my own machine?",
      a: "Yes. stillworks, our free and open-source verification loop, runs on your machine: npx stillworks dev finds your dev server and re-runs your signup, login and checkout journeys on every change Claude Code or Cursor makes. Through MCP, the agent can write those journeys itself. npx stillworks check runs this same page check from your terminal: github.com/valmirjunior2109-spec/stillworks.",
    },
    {
      q: "Does it test flows behind a login?",
      a: "Yes, with a test account. Open “Also test the area behind the login” under the form and give the email and password of a test account. The agent signs in once and uses the inside of your app without sending or changing data. We never save the account. Google, email-link and CAPTCHA logins aren't supported.",
    },
    {
      q: "Do I need an account or an email?",
      a: "No. Paste a URL and run the check. The email is optional: leave it if you want to join the launch list. You only enter an email at checkout, if you buy the full report.",
    },
  ] as FaqItem[],
};

type CheckCopy = typeof en;

const pt: CheckCopy = {
  meta: {
    title: "Teste grátis para apps feitos com IA: veja seu app num navegador de verdade",
    description:
      "Cole a URL de um app que você fez com Lovable, Bolt, Cursor, Claude Code ou v0. A Pearcrow abre o app num navegador de verdade e encontra erros de JavaScript, requisições com falha, links quebrados e páginas que não carregam. Grátis.",
  },
  eyebrow: "Pearcrow Check · Grátis · Relatório em 1 a 2 minutos",
  title: "Descubra se seu app quebrou antes dos seus usuários.",
  sub: "Cole a URL do seu app. Um agente de IA o usa num navegador real, clicando e preenchendo como um cliente, e lista crashes, requisições que falham, páginas quebradas e erros comuns de segurança.",
  submit: "Verificar meu app",
  context: "O agente é grátis. Nada é enviado ou mudado no seu app.",
  worksWith: "Funciona com apps feitos no",
  checkersFor: "Páginas para (em inglês)",
  whatEyebrow: "O que verificamos",
  whatTitle: "O que quebra primeiro quando a IA escreve o código",
  what: [
    { title: "Funciona ao usar", text: "O agente de IA clica nos botões, abre menus e preenche campos em cada tela pública que alcança, e repete o que quebra para ter certeza." },
    { title: "A página carrega", text: "Sem erro de servidor, sem tela em branco, sem página de “não encontrado” onde deveria estar seu app." },
    { title: "Sem erros de JavaScript", text: "Erros não tratados que quebram botões, formulários e telas inteiras sem avisar." },
    { title: "Sem requisições com falha", text: "Chamadas de API, consultas ao Supabase e arquivos que dão erro ou nunca chegam." },
    { title: "Páginas importantes abrem", text: "Seguimos os links de cadastro, login, preços e painel como um visitante faria." },
    { title: "Links internos funcionam", text: "Todo link interno da página, conferido contra 404 e erros de servidor." },
    { title: "Funciona no celular", text: "Uma tela de celular de verdade: a página cabe ou rola para o lado?" },
    { title: "Carrega rápido", text: "Quanto tempo a página leva para carregar num navegador de verdade." },
    { title: "Prévia de link", text: "Título, descrição e imagem para quando alguém compartilha no X, LinkedIn e Slack." },
    { title: "HTTPS", text: "Servido com segurança, sem recursos inseguros." },
    { title: "Erros comuns de segurança", text: "Chaves secretas expostas, .env ou .git públicos, cookies de sessão sem proteção e headers de segurança ausentes." },
  ],
  trustEyebrow: "Seu app, seu teste",
  trustTitle: "Ele olha. Nunca mexe.",
  trustSub: "Você está confiando a nós algo que você construiu. Aqui está exatamente o que o teste faz, e o que ele nunca vai fazer.",
  trust: [
    { title: "Só leitura, como um visitante", text: "O agente usa suas telas públicas como um visitante faria. O que criaria, mudaria ou apagaria algo é parado antes." },
    { title: "Sua conta não é salva", text: "Só entramos se você der uma conta de teste, e nunca a guardamos. Nunca enviamos um formulário de verdade e pulamos links como sair ou apagar." },
    { title: "Privado pelo link", text: "Seu relatório tem um endereço longo e aleatório. Ele não aparece em lugar nenhum e não é indexado por buscadores." },
    { title: "Apague quando quiser", text: "No navegador que você usou, apague o relatório e as capturas de tela com um clique." },
  ],
  fullTitle: "Quer este teste todo dia?",
  fullText: `O teste grátis roda uma vez. O ${SITE_NAME} Monitor roda todo dia no seu app publicado, sozinho, e te avisa por e-mail só quando algo novo quebra. US$ 19/mês, cancele sozinho quando quiser.`,
  founding: "Conhecer o Monitor",
  faqTitle: "Dúvidas",
  faq: [
    {
      q: "O que o teste grátis faz exatamente?",
      a: "Ele abre a URL do seu app num navegador Chromium de verdade, no desktop e numa tela de celular, registra erros de JavaScript, erros de console e requisições de rede que falharam, abre até três páginas importantes (cadastro, login, preços, painel), confere os links internos e tira capturas de tela. Na segurança, ele lê o código que seu app já manda para todo visitante atrás de chaves secretas, confere se /.env e /.git estão públicos, repete até três leituras da sua API como se viessem de outro site e olha headers, cookies e source maps. Ele nunca guarda uma chave ou um arquivo que encontra. Depois, um agente de IA usa o app por até um minuto e meio: passa pelas telas, clica nos botões e preenche campos, e repete numa aba limpa o que quebra. Quem mede a quebra é o navegador; a IA só escolhe o que testar. Leva de um a dois minutos.",
    },
    {
      q: "O que é grátis e o que é pago?",
      a: `O teste é grátis e mostra o resultado na hora: quantos problemas, de que tipo e o mais grave inteiro. O relatório completo, com todos os problemas, a evidência, os passos para reproduzir, o prompt para o seu agente de IA e o reteste depois das correções, custa ${REPORT_UNLOCK_PRICES.pt.label}, pagamento único, e desbloqueia no próprio relatório. Se o teste achar no máximo um problema, o relatório sai inteiro de graça.`,
    },
    {
      q: "Ele muda alguma coisa no meu app?",
      a: "Não. O agente clica e preenche campos, mas o que enviaria ou mudaria dados é parado antes de sair do navegador, então nenhum formulário é enviado de verdade. Ele só entra com uma conta de teste que você der, nunca cria contas e pula sair e apagar.",
    },
    {
      q: "Quais apps posso testar?",
      a: `Qualquer URL pública: apps feitos com Claude Code, Lovable, Base44, Bolt, Replit, Cursor ou v0, publicados na Vercel, Netlify ou em qualquer lugar. Teste só apps que são seus ou que você tem permissão para testar. Endereços locais (localhost) e redes privadas não podem ser testados. Você pode fazer ${CHECK_LIMIT_PER_HOUR} testes por hora.`,
    },
    {
      q: "Quem pode ver meu relatório?",
      a: "Só quem recebe o link de você. É um endereço longo e aleatório que não publicamos, não listamos e não deixamos buscadores indexarem. No navegador que você usou para o teste, dá para apagar o relatório e as capturas de tela a qualquer momento.",
    },
    {
      q: "Posso rodar isso na minha máquina?",
      a: "Pode. O stillworks, nosso loop de verificação grátis e open source, roda na sua máquina: npx stillworks dev encontra seu servidor de desenvolvimento e roda de novo suas jornadas de cadastro, login e checkout a cada mudança do Claude Code ou do Cursor. Pelo MCP, o próprio agente pode escrever essas jornadas. npx stillworks check faz este mesmo teste de páginas no terminal: github.com/valmirjunior2109-spec/stillworks.",
    },
    {
      q: "Ele testa fluxos com login?",
      a: "Testa, com uma conta de teste. Abra “Testar também a área com login” embaixo do formulário e dê o e-mail e a senha de uma conta de teste. O agente entra uma vez e usa o app por dentro sem enviar nem mudar dados. Nunca salvamos a conta. Login com Google, por link no e-mail ou com CAPTCHA não funciona.",
    },
    {
      q: "Preciso de conta ou de e-mail?",
      a: "Não. Cole uma URL e rode o teste. O e-mail é opcional: deixe se quiser entrar na lista de lançamento. Você só coloca um e-mail no pagamento, se comprar o relatório completo.",
    },
  ],
};

export const CHECK_COPY: Record<Locale, CheckCopy> = { en, pt };

function Platforms({ label }: { label: ReactNode }) {
  return (
    <p className="mt-3 text-sm text-muted">
      {label}{" "}
      {PLATFORMS.map((p, i) => (
        <span key={p.slug}>
          <Link href={`/app-checker/${p.slug}`}>{p.name}</Link>
          {i < PLATFORMS.length - 1 ? " · " : ""}
        </span>
      ))}
    </p>
  );
}

export function CheckLanding({ locale }: { locale: Locale }) {
  const t = CHECK_COPY[locale];
  return (
    <div lang={HTML_LANG[locale]}>
      <WaitlistTracker />
      <section aria-labelledby="check-heading" className="zone-blast zone-hero relative overflow-hidden">
        <Swoosh edge="top" />
        <Swoosh edge="bottom" />
        <div className="container-page relative pb-28 pt-28 text-center sm:pb-36 sm:pt-32">
          <p className="eyebrow justify-center">{t.eyebrow}</p>
          <h1 id="check-heading" className="mx-auto mt-4 max-w-3xl text-4xl font-bold leading-[1.08] sm:text-6xl">
            {t.title}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted sm:text-xl">{t.sub}</p>
          <div className="mx-auto mt-9 max-w-xl">
            <CheckForm source="check_hero" locale={locale} submitLabel={t.submit} />
          </div>
          <p className="mt-4 text-[15px] text-muted">
            {t.worksWith} <span className="font-mono text-[14px] text-ink">Lovable · Bolt · v0 · Cursor · Claude Code</span>
          </p>
          <CheckStatsLine className="mx-auto mt-3 max-w-xl" locale={locale} />
          <Platforms label={t.checkersFor} />
        </div>
      </section>

      <section aria-labelledby="what-heading" className="container-page py-16 sm:py-24">
        <p className="eyebrow">{t.whatEyebrow}</p>
        <h2 id="what-heading" className="mt-3 max-w-2xl text-3xl font-bold sm:text-[2.5rem] sm:leading-[1.1]">
          {t.whatTitle}
        </h2>
        <ul className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {t.what.map(({ title, text }, i) => {
            const Icon = WHAT_ICONS[i];
            return (
              <li key={title} className="bg-bg p-6">
                <Icon aria-hidden="true" className="h-6 w-6 text-accent" />
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1.5 text-[15px] text-muted">{text}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="trust-heading" className="border-y border-line bg-surface">
        <div className="container-page py-16 sm:py-20">
          <p className="eyebrow">{t.trustEyebrow}</p>
          <h2 id="trust-heading" className="mt-3 max-w-2xl text-3xl font-bold sm:text-[2.5rem] sm:leading-[1.1]">
            {t.trustTitle}
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-muted">{t.trustSub}</p>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.trust.map(({ title, text }, i) => {
              const Icon = TRUST_ICONS[i];
              return (
                <li key={title}>
                  <Icon aria-hidden="true" className="h-6 w-6 text-accent" />
                  <h3 className="mt-3 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-[15px] text-muted">{text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {MONITOR_ON_SALE && (
      <section aria-labelledby="full-heading" className="container-page pt-16 sm:pt-24">
        <div className="rounded-md border border-line-strong bg-surface p-6 sm:p-10">
          <FileWarning aria-hidden="true" className="h-7 w-7 text-accent" />
          <h2 id="full-heading" className="mt-4 max-w-2xl text-2xl font-bold sm:text-3xl">
            {t.fullTitle}
          </h2>
          <p className="mt-3 max-w-2xl text-muted">{t.fullText}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={localePath(locale, FOUNDING_PATH)} data-cta="check_founding" className={buttonClasses("primary", "lg", "h-auto !whitespace-normal py-3")}>
              {t.founding}
            </Link>
          </div>
        </div>
      </section>
      )}

      <section aria-labelledby="faq-heading" className="container-page max-w-3xl py-16 sm:py-24">
        <h2 id="faq-heading" className="text-3xl font-bold">
          {t.faqTitle}
        </h2>
        <div className="mt-6">
          <FaqList items={t.faq} />
        </div>
      </section>
    </div>
  );
}
