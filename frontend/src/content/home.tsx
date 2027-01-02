import Link from "next/link";
import type { FaqItem } from "@/components/FaqList";
import { CLOUD_COPY } from "@/content/cloud";
import { FOUNDING_TERMS, PRO_PRICE } from "@/lib/founding";
import type { Locale } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/lib/site";

/**
 * Os textos da home nos dois idiomas. A estrutura fica em components/home/HomePage.tsx; aqui só o que se lê.
 *
 * Posicionamento (2027-01-01, docs/marca/posicionamento.md): o topo fala do cliente que não conseguiu pagar e já começa o
 * Cloud, grátis para um projeto (2027-01-02). O script open source sem chave continua, para quem não quer servidor nenhum: a pessoa abre o
 * próprio app com ?pearcrow e vê o que falha com ela. Os planos são os de content/cloud.ts.
 *
 * Regra de honestidade: "disponível" só o que roda hoje: o script (probe/ no repositório stillworks), o teste por URL
 * (/check), o monitor diário das páginas públicas, grátis para um app, o stillworks e o Cloud. O script grátis vê só a
 * aba de quem o abriu: quem pega os erros dos visitantes é o Cloud. Nada de depoimento, número de clientes ou certificação.
 */

const en = {
  meta: {
    title: "Know when a customer can't pay or sign up in your AI-built app",
    description: "Pearcrow shows the checkouts, sign-ups and AI calls that fail in your live app, and writes the prompt your AI needs to fix them. Free for one project.",
    keywords: ["open source error tracking", "vibe coding errors", "AI-built app debugging", "Lovable", "Bolt", "v0", "Cursor", "Claude Code", "API rate limit 429", "checkout not working"],
  },
  hero: {
    tag: "For founders who launch with Lovable, Cursor or Claude Code",
    h1: "A customer couldn't pay. Did you know?",
    h1Mark: "Did you know?",
    sub: "Checkouts, sign-ups and AI calls fail without telling you. Pearcrow shows what broke, where the visitor clicked and what your server answered, ready to paste into your AI.",
    example: "See an example dashboard",
    freeTitle: "Rather keep everything on your own screen?",
    freeNote: "The open-source script needs no key and sends nothing. Open your app with ?pearcrow at the end of the address, and a small panel shows what fails while you use it.",
  },
  panel: {
    label: "Example of a Pearcrow dashboard with three problems in a live app",
    caption: "Example with made-up problems.",
    title: "3 problems",
    copy: CLOUD_COPY.en.dash.copyAgent,
    items: [
      { title: "Checkout: Rate limit hit (3x)", where: "POST /api/checkout → 429", why: "Too many requests in a short time, so this one was refused." },
      { title: "AI: Out of credits", where: "POST /api/chat → 429", why: "The provider says the account has no credit or quota left." },
      { title: "Sign-up: Blocked by a database rule", where: "POST /rest/v1/profiles → 403", why: "A row-level security policy refused this read or write." },
    ],
  },
  how: {
    title: "One line, and you can see it working",
    steps: CLOUD_COPY.en.how.steps,
    visitors: "Your visitors see nothing, and nothing is stored in their browsers.",
  },
  compare: {
    title: "Be the founder who finds out first",
    text: "You launch fast. When something breaks, hear it before your customer gives up, not after you gave up on the idea.",
    items: [
      { name: "Claude, ChatGPT, Cursor", does: "Fix the bug you tell them about.", gap: "Nobody told you about the customer who got an error and left." },
      { name: "Sentry", does: "Records errors in depth, for developers.", gap: "You set it up and read technical details to find what matters." },
      { name: "Pearcrow Cloud", does: "Shows where a visitor got stuck, in plain words, with a prompt to paste into your AI.", gap: "It can't read your server's logs or fix the code by itself." },
    ],
  },
  check: {
    title: "Rather not install anything?",
    text: "Paste your app's address. We open its public pages in a real browser and send you a report in one to two minutes. From the report you can turn on a free daily check for one app.",
    submit: "Check my app free",
  },
  faqTitle: "Questions",
  faq: [
    { q: "Does it slow down my app or change anything for visitors?", a: "Visitors download one small file, about 12 KB compressed. They see no panel, and your app's requests work as before. With a key, it watches for failures; without one, it stops at once unless the address has ?pearcrow." },
    { q: "Does the script send my data anywhere?", a: "With a Cloud key, it sends failures to your dashboard: the error, the page, the request without parameters and the name of the last button clicked, never what people type. Without a key, it sends nothing. In both cases, keys, tokens, emails and address parameters are removed first. The filter works by patterns, so read a report before you post it in public." },
    { q: "Can someone else open the panel on my site?", a: "Yes, anyone can add ?pearcrow. They only see the errors of their own tab, the same ones their browser's developer tools already show." },
    { q: "What can't it see?", a: "The reason behind a plain 500 (that is in your server's logs), failures your server answers as a success, and whatever happens inside frames from other sites, such as the Stripe card field." },
    { q: "How does it know the cause?", a: "With rules that read the status and the error message. It isn't AI, and it can be wrong, so it says likely cause." },
    { q: "How is this different from Sentry?", a: "Sentry records errors from all your users and needs an account and setup. It goes deeper than we do and has a free plan. Pearcrow is for founders who don't want to read technical details: one line, and a prompt your AI can use when a visitor gets stuck. If you already use Sentry and read it, keep it." },
    { q: "What's free, and when do I pay?", a: `One project is free: every problem with its complete fix prompt, 2,000 failures a month and 7 days of history, with no card. Pro is ${PRO_PRICE} a month for unlimited projects, 50,000 failures a month, 90 days of history and alerts as they happen. You cancel yourself anytime, and the first payment is refundable on request within ${FOUNDING_TERMS.refundDays} days. The script stays free and open source either way. Questions: ${SUPPORT_EMAIL}.` },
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
    description: "A Pearcrow mostra os checkouts, cadastros e chamadas de IA que falham no seu app no ar, e escreve o prompt que a sua IA precisa para corrigir. Grátis para um projeto.",
    keywords: ["monitorar erros open source", "erros vibe coding", "app feito com IA", "Lovable", "Bolt", "v0", "Cursor", "Claude Code", "erro 429", "checkout não funciona"],
  },
  hero: {
    tag: "Para founders que lançam com Lovable, Cursor ou Claude Code",
    h1: "Seu cliente não conseguiu pagar. Você ficou sabendo?",
    h1Mark: "Você ficou sabendo?",
    sub: "Checkouts, cadastros e chamadas de IA falham sem te avisar. A Pearcrow mostra o que quebrou, onde o visitante clicou e o que o servidor respondeu, pronto para colar na sua IA.",
    example: "Ver um painel de exemplo",
    freeTitle: "Prefere deixar tudo na sua tela?",
    freeNote: "O script open source não precisa de chave e não envia nada. Abra seu app com ?pearcrow no fim do endereço, e um painel pequeno mostra o que falha enquanto você usa.",
  },
  panel: {
    label: "Exemplo de um painel da Pearcrow com três problemas num app no ar",
    caption: "Exemplo com problemas inventados.",
    title: "3 problemas",
    copy: CLOUD_COPY.pt.dash.copyAgent,
    items: [
      { title: "Checkout: Limite de uso atingido (3x)", where: "POST /api/checkout → 429", why: "Foram pedidos demais em pouco tempo, então este foi recusado." },
      { title: "IA: Sem créditos", where: "POST /api/chat → 429", why: "O provedor diz que a conta não tem mais crédito ou cota." },
      { title: "Cadastro: Bloqueado por uma regra do banco", where: "POST /rest/v1/profiles → 403", why: "Uma regra de segurança por linha (RLS) recusou esta leitura ou gravação." },
    ],
  },
  how: {
    title: "Uma linha, e você vê funcionando",
    steps: CLOUD_COPY.pt.how.steps,
    visitors: "Seus visitantes não veem nada, e nada fica guardado no navegador deles.",
  },
  compare: {
    title: "Seja o founder que descobre primeiro",
    text: "Você lança rápido. Quando algo quebrar, saiba antes de o cliente desistir, e não depois de você desistir da ideia.",
    items: [
      { name: "Claude, ChatGPT, Cursor", does: "Corrigem o erro que você conta.", gap: "Ninguém te contou do cliente que viu um erro e foi embora." },
      { name: "Sentry", does: "Registra erros a fundo, para desenvolvedores.", gap: "Você configura e lê detalhes técnicos para achar o que importa." },
      { name: "Pearcrow Cloud", does: "Mostra onde um visitante travou, em linguagem simples, com um prompt para colar na sua IA.", gap: "Não lê os logs do seu servidor nem corrige o código sozinho." },
    ],
  },
  check: {
    title: "Prefere não instalar nada?",
    text: "Cole o endereço do seu app. Abrimos as páginas públicas num navegador de verdade e o relatório sai em um a dois minutos. Nele você pode ligar um teste diário grátis para um app.",
    submit: "Testar meu app grátis",
  },
  faqTitle: "Dúvidas",
  faq: [
    { q: "Ele deixa meu app lento ou muda algo para os visitantes?", a: "Os visitantes baixam um arquivo pequeno, de cerca de 12 KB comprimido. Eles não veem painel nenhum, e as requisições do seu app funcionam como antes. Com uma chave, ele fica de olho nas falhas; sem chave, para na hora se o endereço não tiver ?pearcrow." },
    { q: "O script envia meus dados para algum lugar?", a: "Com uma chave do Cloud, ele manda as falhas para o seu painel: o erro, a página, a requisição sem parâmetros e o nome do último botão clicado, nunca o que as pessoas digitam. Sem chave, não manda nada. Nos dois casos, chaves, tokens, e-mails e parâmetros do endereço são removidos antes. O filtro funciona por padrões, então leia o relatório antes de postar em público." },
    { q: "Outra pessoa pode abrir o painel no meu site?", a: "Sim, qualquer um pode colocar ?pearcrow. A pessoa só vê os erros da própria aba, os mesmos que as ferramentas de desenvolvedor do navegador já mostram." },
    { q: "O que ele não vê?", a: "O motivo por trás de um erro 500 (ele está nos logs do seu servidor), falhas que o seu servidor responde como sucesso e o que acontece dentro de quadros de outros sites, como o campo de cartão do Stripe." },
    { q: "Como ele sabe a causa?", a: "Com regras que leem o status e a mensagem de erro. Não é IA e pode errar, por isso ele diz causa provável." },
    { q: "Qual é a diferença para o Sentry?", a: "O Sentry registra erros de todos os seus usuários e precisa de conta e configuração. Ele vai mais fundo que a gente e tem plano grátis. A Pearcrow é para founders que não querem ler detalhes técnicos: uma linha, e um prompt que a sua IA sabe usar quando um visitante trava. Se você já usa o Sentry e lê os avisos, continue com ele." },
    { q: "O que é grátis e quando eu pago?", a: `Um projeto é grátis: todos os problemas com o prompt de correção completo, 2 mil falhas por mês e 7 dias de histórico, sem cartão. O Pro custa ${PRO_PRICE} por mês: projetos sem limite, 50 mil falhas por mês, 90 dias de histórico e alertas assim que acontece. Você cancela sozinho quando quiser, e a primeira mensalidade é reembolsável a pedido em até ${FOUNDING_TERMS.refundDays} dias. O script continua grátis e open source de qualquer forma. Dúvidas: ${SUPPORT_EMAIL}.` },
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
