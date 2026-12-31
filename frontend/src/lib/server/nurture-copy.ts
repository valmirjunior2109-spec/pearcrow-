/**
 * Os textos da sequência de e-mails da lista de espera, em inglês e português. Voz: o Valmir, em primeira pessoa
 * (docs/marca/posicionamento.md): concreto, honesto sobre o estágio, nada de "revolucionário" nem de prometer zero bugs.
 * O que ainda não existe aparece como "em desenvolvimento"; a contagem de vagas é a real (/api/founding/spots).
 *
 * Cada e-mail é texto: parágrafos (string) e listas (string[]). O layout em HTML e o rodapé com o descadastro
 * ficam em nurture.ts.
 */
import type { Locale } from "@/lib/i18n";

export type Block = string | string[];
export interface Mail {
  subject: string;
  blocks: Block[];
}

export interface MailContext {
  name: string | null;
  checkUrl: string;
  /** o teste de cadastro (/check/signup): só em inglês por enquanto */
  signupUrl: string;
  freeCheckUrl: string;
  referralUrl: string | null;
  /** o fluxo que a pessoa quer ver testado primeiro (o campo priority_flow da inscrição) */
  flow: string | null;
  spotsLeft: number | null;
  spotsTotal: number;
}

export interface FollowupContext extends MailContext {
  host: string;
  problems: number;
  /** os primeiros problemas, já em texto ("JavaScript crash (/pricing)") */
  lines: string[];
  reportUrl: string;
}

const FLOW: Record<Locale, Record<string, string>> = {
  en: { signup: "your sign-up", login: "your login", checkout: "your checkout", form: "your forms", logged_in: "the pages behind your login" },
  pt: { signup: "o seu cadastro", login: "o seu login", checkout: "o seu checkout", form: "os seus formulários", logged_in: "as páginas depois do login" },
};

export function flowLabel(flow: string | null, locale: Locale): string | null {
  return (flow && FLOW[locale][flow]) || null;
}

const hi = (name: string | null, locale: Locale) => (name ? `${locale === "pt" ? "Oi" : "Hi"} ${name.split(/\s+/)[0]},` : locale === "pt" ? "Oi," : "Hi,");

const spotsLine = (c: MailContext, locale: Locale) =>
  c.spotsLeft == null
    ? locale === "pt"
      ? `São ${c.spotsTotal} vagas no total, porque eu faço cada verificação pessoalmente.`
      : `There are ${c.spotsTotal} spots in total, because I do every check myself.`
    : locale === "pt"
      ? `Restam ${c.spotsLeft} de ${c.spotsTotal} vagas, porque eu faço cada verificação pessoalmente.`
      : `There are ${c.spotsLeft} of ${c.spotsTotal} spots left, because I do every check myself.`;

export const NURTURE_MAIL = {
  en: {
    welcome: (c: MailContext): Mail => ({
      subject: "You're on the list. Here's what you can do today",
      blocks: [
        hi(c.name, "en"),
        "I'm Valmir, I'm building Pearcrow. Thanks for joining the list.",
        "The short version: Pearcrow opens your app in a real browser and shows you what broke, with the evidence, before your users find it.",
        "Three things you can do today:",
        [
          `Run the free check on your public pages. No sign-up, one to two minutes: ${c.checkUrl}`,
          `Test your sign-up: it fills in your form like a real user and tells you the exact field it broke at: ${c.signupUrl}`,
          `If your login or checkout makes you money: I test those flows by hand, and the first check is free: ${c.freeCheckUrl}`,
          ...(c.referralUrl ? [`Share your link. Each friend who joins moves you up 10 spots: ${c.referralUrl}`] : []),
        ],
        "And one favor: reply and tell me what you're building. I read every reply.",
        "Valmir",
      ],
    }),
    run_check: (c: MailContext): Mail => ({
      subject: "One URL, one minute",
      blocks: [
        hi(c.name, "en"),
        "Quick one: you joined the list, but you haven't run a check yet.",
        `Paste your app's URL here: ${c.checkUrl}`,
        "It opens your public pages on desktop and on a phone-sized screen and lists JavaScript crashes, failed requests, broken pages and links, and layouts that overflow on mobile. Each problem comes with the evidence, in a format you can paste straight into Claude Code, Cursor or Codex.",
        "It's read-only: it never logs in and never submits a form.",
        `Got a sign-up form? There's a second test for that one: it signs up like a real user and tells you the exact field it broke at. ${c.signupUrl}`,
        "The best moment to run it is right after your agent says “Done.”",
        "Valmir",
      ],
    }),
    founding: (c: MailContext): Mail => {
      const flow = flowLabel(c.flow, "en");
      return {
        subject: flow ? `I'll test ${flow} by hand` : "I'll test the flows that make you money, by hand",
        blocks: [
          hi(c.name, "en"),
          flow
            ? `When you joined, you said ${flow} is the flow you'd want checked first.`
            : "The flows that make you money (sign-up, login, checkout) sit behind a form or a login, where the free page check can't reach.",
          `Sign-up is automated now: the sign-up test fills in your form like a real user and tells you the exact field it broke at. ${c.signupUrl}`,
          "Login and checkout are still in development. Until they ship, I test them myself. That's the Founding Customers plan:",
          [
            `Your first check is free. Send me the URL and the flows; within 48 hours you get a report with screenshots of every step.`,
            "After that, an optional monthly plan: a weekly check by hand. Cancel anytime.",
            "When the automated product launches, it's included at the same price.",
          ],
          spotsLine(c, "en"),
          `Start with the free check: ${c.freeCheckUrl}`,
          "Valmir",
        ],
      };
    },
    lesson: (c: MailContext): Mail => ({
      subject: "The bug your agent can't see",
      blocks: [
        hi(c.name, "en"),
        "Here's a kind of bug that's easy to ship with an AI agent: the change is correct, and the app is still broken.",
        [
          "An env variable that only exists in .env.local, so production never gets it.",
          "A fetch to http://localhost that works on your laptop and nowhere else.",
          "import ./components/button when the file is Button.tsx: fine on macOS, “module not found” on a Linux server.",
          "CORS, the day the API moves to its own domain.",
        ],
        "None of these shows up in the diff or in unit tests. All of them show up the first time a real browser loads the page.",
        "A two-minute habit after every deploy: open the pages next to the one you changed, with DevTools on the Console and Network tabs.",
        `Or let the free check do it: ${c.checkUrl}. If you want it every day, turn on the Monitor from your report (free, in beta): it emails you only when something new breaks.`,
        "Valmir",
      ],
    }),
    last_call: (c: MailContext): Mail => ({
      subject: c.spotsLeft != null ? `${c.spotsLeft} founding ${c.spotsLeft === 1 ? "spot" : "spots"} left` : "Last note about the founding spots",
      blocks: [
        hi(c.name, "en"),
        "Last email about this, I promise.",
        spotsLine(c, "en"),
        `If a broken login or checkout would cost you money this month, the free first check is the cheapest insurance I know: I test those flows by hand and send you the report with screenshots in 48 hours. ${c.freeCheckUrl}`,
        "If now isn't the time, that's fine. You'll stay on the list and hear from me when the automated version launches.",
        "Valmir",
      ],
    }),
    check_followup: (c: FollowupContext): Mail => ({
      subject: `${c.problems} possible ${c.problems === 1 ? "problem" : "problems"} on ${c.host}`,
      blocks: [
        hi(c.name, "en"),
        `You ran a free check on ${c.host}. It found ${c.problems} possible ${c.problems === 1 ? "problem" : "problems"} on your public pages:`,
        c.lines,
        `The full report, with the evidence to paste into your coding agent: ${c.reportUrl}`,
        `One thing the check can't see: anything behind a form or a login. If ${c.host} has a sign-up, login or checkout, that's where the expensive bugs live, and I test those by hand. The first check is free: ${c.freeCheckUrl}`,
        "Valmir",
        "P.S. Fixed something? Open the report and run “Check again” to compare.",
      ],
    }),
    footer: (unsubscribe: string) => `You're getting this because you joined the Pearcrow list. Don't want these emails? Unsubscribe: ${unsubscribe}`,
  },
  pt: {
    welcome: (c: MailContext): Mail => ({
      subject: "Você está na lista. O que dá para fazer hoje",
      blocks: [
        hi(c.name, "pt"),
        "Eu sou o Valmir, estou construindo a Pearcrow. Obrigado por entrar na lista.",
        "Em uma frase: a Pearcrow abre o seu app num navegador real e mostra o que quebrou, com a evidência, antes dos seus usuários encontrarem.",
        "Três coisas que você já pode fazer hoje:",
        [
          `Rodar o teste grátis nas suas páginas públicas. Sem cadastro, um a dois minutos: ${c.checkUrl}`,
          `Testar o seu cadastro: ele preenche o formulário como um usuário de verdade e diz em qual campo quebrou: ${c.signupUrl}`,
          `Se o seu login ou checkout dão dinheiro: eu testo esses fluxos à mão, e a primeira verificação é grátis: ${c.freeCheckUrl}`,
          ...(c.referralUrl ? [`Compartilhar o seu link. Cada amigo que entra te sobe 10 posições: ${c.referralUrl}`] : []),
        ],
        "E um favor: responda contando o que você está construindo. Eu leio todas as respostas.",
        "Valmir",
      ],
    }),
    run_check: (c: MailContext): Mail => ({
      subject: "Uma URL, um minuto",
      blocks: [
        hi(c.name, "pt"),
        "Rapidinho: você entrou na lista, mas ainda não rodou nenhum teste.",
        `Cole a URL do seu app aqui: ${c.checkUrl}`,
        "Ele abre as suas páginas públicas no computador e numa tela de celular e lista erros de JavaScript, requisições que falham, páginas e links quebrados e layouts que estouram no celular. Cada problema vem com a evidência, num formato que você cola direto no Claude Code, no Cursor ou no Codex.",
        "É só leitura: nunca faz login e nunca envia formulário.",
        `Tem formulário de cadastro? Para ele existe um segundo teste: ele se cadastra como um usuário de verdade e diz em qual campo quebrou. ${c.signupUrl}`,
        "A melhor hora de rodar é logo depois que o seu agente diz “Pronto”.",
        "Valmir",
      ],
    }),
    founding: (c: MailContext): Mail => {
      const flow = flowLabel(c.flow, "pt");
      return {
        subject: flow ? `Eu testo ${flow} à mão` : "Eu testo à mão os fluxos que dão dinheiro",
        blocks: [
          hi(c.name, "pt"),
          flow
            ? `Quando você entrou, disse que ${flow} é o fluxo que gostaria de ver testado primeiro.`
            : "Os fluxos que dão dinheiro (cadastro, login, checkout) ficam atrás de um formulário ou de um login, onde o teste grátis das páginas não chega.",
          `O cadastro já é automático: o teste de cadastro preenche o formulário como um usuário de verdade e diz em qual campo quebrou. ${c.signupUrl}`,
          "Login e checkout ainda estão em desenvolvimento. Até saírem, eu mesmo testo. É o plano Founding Customers:",
          [
            "A primeira verificação é grátis. Você me manda a URL e os fluxos; em até 48 horas recebe um relatório com prints de cada passo.",
            "Depois, uma assinatura mensal opcional: uma verificação por semana, à mão. Cancele quando quiser.",
            "Quando o produto automático lançar, ele entra pelo mesmo preço.",
          ],
          spotsLine(c, "pt"),
          `Comece pela verificação grátis: ${c.freeCheckUrl}`,
          "Valmir",
        ],
      };
    },
    lesson: (c: MailContext): Mail => ({
      subject: "O bug que o seu agente não vê",
      blocks: [
        hi(c.name, "pt"),
        "Um tipo de bug fácil de publicar com um agente de IA: a mudança está certa, e o app continua quebrado.",
        [
          "Uma variável de ambiente que só existe no .env.local, e a produção nunca recebe.",
          "Um fetch para http://localhost que funciona no seu computador e em nenhum outro lugar.",
          "import ./components/button quando o arquivo é Button.tsx: funciona no macOS, dá “module not found” num servidor Linux.",
          "CORS, no dia em que a API vai para um domínio próprio.",
        ],
        "Nenhum deles aparece no diff nem nos testes unitários. Todos aparecem na primeira vez que um navegador de verdade abre a página.",
        "Um hábito de dois minutos depois de cada deploy: abra as páginas vizinhas à que você mudou, com o DevTools nas abas Console e Network.",
        `Ou deixe o teste grátis fazer isso: ${c.checkUrl}. Para ter isso todo dia, ligue o Monitor pelo relatório (grátis, em beta): ele só manda e-mail quando algo novo quebra.`,
        "Valmir",
      ],
    }),
    last_call: (c: MailContext): Mail => ({
      subject: c.spotsLeft != null ? `${c.spotsLeft} ${c.spotsLeft === 1 ? "vaga" : "vagas"} de Founding Customer` : "Último aviso sobre as vagas de Founding Customer",
      blocks: [
        hi(c.name, "pt"),
        "Último e-mail sobre isso, prometo.",
        spotsLine(c, "pt"),
        `Se um login ou um checkout quebrado te custaria dinheiro este mês, a primeira verificação grátis é o seguro mais barato que eu conheço: eu testo esses fluxos à mão e te mando o relatório com prints em 48 horas. ${c.freeCheckUrl}`,
        "Se agora não é a hora, tudo bem. Você continua na lista e recebe notícias quando a versão automática lançar.",
        "Valmir",
      ],
    }),
    check_followup: (c: FollowupContext): Mail => ({
      subject: `${c.problems} ${c.problems === 1 ? "possível problema" : "possíveis problemas"} em ${c.host}`,
      blocks: [
        hi(c.name, "pt"),
        `Você rodou um teste grátis em ${c.host}. Ele encontrou ${c.problems} ${c.problems === 1 ? "possível problema" : "possíveis problemas"} nas páginas públicas:`,
        c.lines,
        `O relatório completo, com a evidência para colar no seu agente: ${c.reportUrl}`,
        `Uma coisa que o teste não vê: o que fica atrás de um formulário ou de um login. Se ${c.host} tem cadastro, login ou checkout, é lá que moram os bugs caros, e esses eu testo à mão. A primeira verificação é grátis: ${c.freeCheckUrl}`,
        "Valmir",
        "P.S. Corrigiu algo? Abra o relatório e use “Testar de novo” para comparar.",
      ],
    }),
    footer: (unsubscribe: string) => `Você recebe este e-mail porque entrou na lista da Pearcrow. Não quer mais? Descadastrar: ${unsubscribe}`,
  },
} satisfies Record<Locale, unknown>;
