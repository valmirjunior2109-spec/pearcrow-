import Link from "next/link";
import type { FaqItem } from "@/components/FaqList";
import { FOUNDING_TERMS, PRO_PRICE } from "@/lib/founding";
import type { Locale } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/lib/site";

/**
 * Os textos da home nos dois idiomas. A estrutura fica em components/home/HomePage.tsx; aqui só o que se lê.
 *
 * Posicionamento (2027-01-01, docs/marca/posicionamento.md): o topo fala do cliente que não conseguiu pagar, que é o que
 * o Cloud pega (erros de todos os visitantes, em /cloud, pago desde o primeiro dia). O script open source é o começo sem conta:
 * a pessoa abre o próprio app com ?pearcrow e vê o que falha com ela. O cartão só promete o que o Cloud faz hoje.
 *
 * Regra de honestidade: "disponível" só o que roda hoje: o script (probe/ no repositório stillworks), o teste por URL
 * (/check), o monitor diário das páginas públicas, grátis para um app, o stillworks e o Cloud. O script grátis vê só a
 * aba de quem o abriu: quem pega os erros dos visitantes é o Cloud. Nada de depoimento, número de clientes ou certificação.
 */

const en = {
  meta: {
    title: "Know when a customer can't pay or sign up in your AI-built app",
    description: "Pearcrow shows the checkouts, sign-ups and AI calls that fail in your live app, with the likely cause. Free on your own screen, or an email when it happens to a visitor.",
    keywords: ["open source error tracking", "vibe coding errors", "AI-built app debugging", "Lovable", "Bolt", "v0", "Cursor", "Claude Code", "API rate limit 429", "checkout not working"],
  },
  hero: {
    tag: "For founders who launch with Lovable, Cursor or Claude Code",
    h1: "A customer couldn't pay. Did you know?",
    h1Mark: "Did you know?",
    sub: "Checkouts, sign-ups and AI calls fail without telling you. Pearcrow emails you when a visitor hits something new, with the likely cause and a report your AI can use to fix it.",
    cloud: `Turn on alerts for ${PRO_PRICE}/month`,
    cloudNote: `Cancel yourself anytime. First payment refundable within ${FOUNDING_TERMS.refundDays} days.`,
    free: "Or start free, on your own screen",
    freeTitle: "Start free, on your own screen",
    freeNote: "Open source, no account. Shows what fails while you use your app.",
  },
  panel: {
    label: "Example of the Pearcrow panel with three problems in a live app",
    caption: "Example with made-up problems.",
    title: "3 problems",
    copy: "Copy for my agent",
    items: [
      { title: "Checkout: Rate limit hit (3x)", where: "POST /api/checkout → 429", why: "Too many requests in a short time, so this one was refused." },
      { title: "AI: Out of credits", where: "POST /api/chat → 429", why: "The provider says the account has no credit or quota left." },
      { title: "Sign-up: Blocked by a database rule", where: "POST /rest/v1/profiles → 403", why: "A row-level security policy refused this read or write." },
    ],
  },
  how: {
    title: "Working in two minutes",
    steps: [
      { title: "Paste the script", text: "Copy the request and paste it into Lovable, Cursor or Claude Code: your AI installs it. Or put the script first inside your page's <head> yourself. Then publish." },
      { title: "Open your app with ?pearcrow", text: "Add it to the end of the address: your-app.com/?pearcrow. A small panel appears, only for you." },
      { title: "Use your app", text: "Sign up, log in, pay, ask the AI something. Each failure shows up with the likely cause and what to try." },
    ],
    visitors: "Your visitors see nothing: without ?pearcrow, the script stops at once. Nothing leaves your browser.",
  },
  compare: {
    title: "Be the founder who finds out first",
    text: "You launch fast. When something breaks, hear it before your customer gives up, not after you gave up on the idea.",
    items: [
      { name: "Claude, ChatGPT, Cursor", does: "Fix the bug you tell them about.", gap: "Nobody told you about the customer who got an error and left." },
      { name: "Sentry", does: "Records errors in depth, for developers.", gap: "You set it up and read technical details to find what matters." },
      { name: "Pearcrow Cloud", does: "Emails you when a visitor gets stuck, in plain words, with a report to paste into your AI.", gap: "It can't read your server's logs or fix the code by itself." },
    ],
  },
  plans: {
    title: "Free on your screen. Cloud for everyone else's.",
    sub: "A script with no server only sees the browser it runs in. Seeing what broke for a customer takes a server, and that is what Cloud is for.",
    free: {
      name: "Open source",
      price: "US$ 0",
      tagline: "What fails while you use your app",
      items: ["Failed requests, crashes, files that don't load and text nobody can see", "A likely cause and what to try", "A report for Claude Code, Cursor or Lovable", "A post or link that is safe to share", "No account, no limits, MIT license"],
      cta: "Get the script",
    },
    cloud: {
      name: "Cloud",
      price: PRO_PRICE,
      cadence: "/month per app",
      tagline: "What fails for your visitors, while you're away",
      items: ["Failures from all your visitors", "An email when something new breaks", "When it started, how often and about how many visitors", "The likely cause and what to try", "A report for your coding agent"],
      cta: "Get Cloud",
      example: "See an example dashboard",
    },
  },
  check: {
    title: "Rather not install anything?",
    text: "Paste your app's address. We open its public pages in a real browser and send you a report in one to two minutes. From the report you can turn on a free daily check for one app.",
    submit: "Check my app free",
  },
  faqTitle: "Questions",
  faq: [
    { q: "Does it slow down my app or change anything for visitors?", a: "Visitors download one small file, and it stops at once unless the address has ?pearcrow. No panel, nothing recorded, nothing replaced." },
    { q: "Does the script send my data anywhere?", a: "The free script doesn't. What it finds stays in your browser tab and is gone when you close it. Only with a Cloud key does it send failures to your dashboard. In both cases, keys, tokens, emails and address parameters are removed first. The filter works by patterns, so read a report before you post it in public." },
    { q: "Can someone else open the panel on my site?", a: "Yes, anyone can add ?pearcrow. They only see the errors of their own tab, the same ones their browser's developer tools already show." },
    { q: "What can't it see?", a: "Errors in other people's browsers (that takes Cloud), the reason behind a plain 500 (that is in your server's logs), failures your server answers as a success, and whatever happens inside frames from other sites, such as the Stripe card field." },
    { q: "How does it know the cause?", a: "With rules that read the status and the error message. It isn't AI, and it can be wrong, so it says likely cause." },
    { q: "How is this different from Sentry?", a: "Sentry records errors from all your users and needs an account and setup. It goes deeper than we do and has a free plan. Pearcrow is for founders who don't want to read technical details: one line, and an email in plain words when a visitor gets stuck. If you already use Sentry and read it, keep it." },
    { q: "What do I pay for in Cloud?", a: `${PRO_PRICE} a month for one app, with up to 50,000 failures a month. You cancel yourself anytime, and the first payment is refundable on request within ${FOUNDING_TERMS.refundDays} days. The script stays free and open source either way. Questions: ${SUPPORT_EMAIL}.` },
    {
      q: "What happens to my data in the check by address?",
      a: (
        <>
          The report and its screenshots are stored so you can share them. Anyone with the link can view it, it isn&apos;t indexed, and you can delete it from the browser you used. Details are in the <Link href="/privacy">privacy policy</Link>.
        </>
      ),
    },
  ] as FaqItem[],
};

export type HomeCopy = typeof en;

const pt: HomeCopy = {
  meta: {
    title: "Saiba quando um cliente não consegue pagar ou se cadastrar no seu app",
    description: "A Pearcrow mostra os checkouts, cadastros e chamadas de IA que falham no seu app no ar, com a causa provável. Grátis na sua tela, ou um e-mail quando acontece com um visitante.",
    keywords: ["monitorar erros open source", "erros vibe coding", "app feito com IA", "Lovable", "Bolt", "v0", "Cursor", "Claude Code", "erro 429", "checkout não funciona"],
  },
  hero: {
    tag: "Para founders que lançam com Lovable, Cursor ou Claude Code",
    h1: "Seu cliente não conseguiu pagar. Você ficou sabendo?",
    h1Mark: "Você ficou sabendo?",
    sub: "Checkouts, cadastros e chamadas de IA falham sem te avisar. A Pearcrow manda um e-mail quando um visitante encontra algo novo, com a causa provável e um relatório para a sua IA corrigir.",
    cloud: `Ligar os alertas por ${PRO_PRICE}/mês`,
    cloudNote: `Cancele sozinho quando quiser. Primeira mensalidade reembolsável em até ${FOUNDING_TERMS.refundDays} dias.`,
    free: "Ou comece grátis, na sua tela",
    freeTitle: "Comece grátis, na sua tela",
    freeNote: "Open source, sem conta. Mostra o que falha enquanto você usa seu app.",
  },
  panel: {
    label: "Exemplo do painel da Pearcrow com três problemas num app no ar",
    caption: "Exemplo com problemas inventados. O painel é em inglês.",
    title: "3 problems",
    copy: "Copy for my agent",
    items: en.panel.items,
  },
  how: {
    title: "Funcionando em dois minutos",
    steps: [
      { title: "Cole o script", text: "Copie o pedido e cole no Lovable, Cursor ou Claude Code: sua IA instala. Ou coloque você mesmo o script em primeiro lugar dentro do <head> da página. Depois, publique." },
      { title: "Abra seu app com ?pearcrow", text: "Coloque no fim do endereço: seu-app.com/?pearcrow. Um painel pequeno aparece, só para você." },
      { title: "Use seu app", text: "Cadastre-se, entre, pague, pergunte algo à IA. Cada falha aparece com a causa provável e o que tentar." },
    ],
    visitors: "Seus visitantes não veem nada: sem ?pearcrow, o script para na hora. Nada sai do seu navegador.",
  },
  compare: {
    title: "Seja o founder que descobre primeiro",
    text: "Você lança rápido. Quando algo quebrar, saiba antes de o cliente desistir, e não depois de você desistir da ideia.",
    items: [
      { name: "Claude, ChatGPT, Cursor", does: "Corrigem o erro que você conta.", gap: "Ninguém te contou do cliente que viu um erro e foi embora." },
      { name: "Sentry", does: "Registra erros a fundo, para desenvolvedores.", gap: "Você configura e lê detalhes técnicos para achar o que importa." },
      { name: "Pearcrow Cloud", does: "Manda um e-mail quando um visitante trava, em linguagem simples, com um relatório para colar na sua IA.", gap: "Não lê os logs do seu servidor nem corrige o código sozinho." },
    ],
  },
  plans: {
    title: "Grátis na sua tela. Cloud para a tela dos outros.",
    sub: "Um script sem servidor só enxerga o navegador onde roda. Para ver o que quebrou com um cliente é preciso um servidor, e é para isso que serve o Cloud.",
    free: {
      name: "Open source",
      price: "US$ 0",
      tagline: "O que falha enquanto você usa seu app",
      items: ["Requisições que falham, erros de JavaScript, arquivos que não carregam e texto que ninguém consegue ver", "A causa provável e o que tentar", "Um relatório para o Claude Code, Cursor ou Lovable", "Um post ou link seguro para compartilhar", "Sem conta, sem limites, licença MIT"],
      cta: "Pegar o script",
    },
    cloud: {
      name: "Cloud",
      price: PRO_PRICE,
      cadence: "/mês por app",
      tagline: "O que falha com seus visitantes, enquanto você está longe",
      items: ["Falhas de todos os visitantes", "Um e-mail quando algo novo quebra", "Quando começou, com que frequência e cerca de quantos visitantes", "A causa provável e o que tentar", "Um relatório para o seu agente de IA"],
      cta: "Assinar o Cloud",
      example: "Ver um painel de exemplo",
    },
  },
  check: {
    title: "Prefere não instalar nada?",
    text: "Cole o endereço do seu app. Abrimos as páginas públicas num navegador de verdade e o relatório sai em um a dois minutos. Nele você pode ligar um teste diário grátis para um app.",
    submit: "Testar meu app grátis",
  },
  faqTitle: "Dúvidas",
  faq: [
    { q: "Ele deixa meu app lento ou muda algo para os visitantes?", a: "Os visitantes baixam um arquivo pequeno, que para na hora se o endereço não tiver ?pearcrow. Sem painel, sem gravar nada, sem trocar nada." },
    { q: "O script envia meus dados para algum lugar?", a: "O script grátis, não. O que ele acha fica na aba do seu navegador e some quando você a fecha. Só com uma chave do Cloud ele manda as falhas para o seu painel. Nos dois casos, chaves, tokens, e-mails e parâmetros do endereço são removidos antes. O filtro funciona por padrões, então leia o relatório antes de postar em público." },
    { q: "Outra pessoa pode abrir o painel no meu site?", a: "Sim, qualquer um pode colocar ?pearcrow. A pessoa só vê os erros da própria aba, os mesmos que as ferramentas de desenvolvedor do navegador já mostram." },
    { q: "O que ele não vê?", a: "Erros no navegador de outras pessoas (para isso existe o Cloud), o motivo por trás de um erro 500 (ele está nos logs do seu servidor), falhas que o seu servidor responde como sucesso e o que acontece dentro de quadros de outros sites, como o campo de cartão do Stripe." },
    { q: "Como ele sabe a causa?", a: "Com regras que leem o status e a mensagem de erro. Não é IA e pode errar, por isso ele diz causa provável." },
    { q: "Qual é a diferença para o Sentry?", a: "O Sentry registra erros de todos os seus usuários e precisa de conta e configuração. Ele vai mais fundo que a gente e tem plano grátis. A Pearcrow é para founders que não querem ler detalhes técnicos: uma linha, e um e-mail em linguagem simples quando um visitante trava. Se você já usa o Sentry e lê os avisos, continue com ele." },
    { q: "O que eu pago no Cloud?", a: `${PRO_PRICE} por mês para um app, com até 50 mil falhas por mês. Você cancela sozinho quando quiser, e a primeira mensalidade é reembolsável a pedido em até ${FOUNDING_TERMS.refundDays} dias. O script continua grátis e open source de qualquer forma. Dúvidas: ${SUPPORT_EMAIL}.` },
    {
      q: "O que acontece com meus dados no teste por endereço?",
      a: (
        <>
          O relatório e os prints ficam guardados para você compartilhar. Quem tem o link consegue ver, ele não é indexado, e você pode apagá-lo no navegador que usou. Os detalhes estão na <Link href="/privacy">política de privacidade</Link> (em inglês).
        </>
      ),
    },
  ] as FaqItem[],
};

export const HOME_COPY: Record<Locale, HomeCopy> = { en, pt };
