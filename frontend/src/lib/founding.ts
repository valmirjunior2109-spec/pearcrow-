/**
 * Founding Customers: a assinatura paga da Pearcrow. Constantes que o navegador e o servidor dividem
 * (nada de segredo: o id de um preço do Stripe é público, ele aparece no próprio Checkout).
 */

/** O metadata que separa estas assinaturas de qualquer outra compra da mesma conta do Stripe. */
export const FOUNDING_CUSTOMERS_PRODUCT = "founding_customers";

/** O preço recorrente do Stripe. STRIPE_FOUNDING_CUSTOMERS_PRICE_ID troca sem mexer no código (ex.: modo de teste). */
export const DEFAULT_FOUNDING_CUSTOMERS_PRICE_ID = "price_1UaLsA2cdYlX3v8aM3XWVcLT";

/**
 * Os termos da assinatura (o card, o Checkout, a página de sucesso e /terms leem daqui).
 * Desde 2026-12-17 a assinatura é o Pearcrow Monitor: verificação diária automática das páginas públicas, com alerta
 * por e-mail quando algo novo quebra. Nada é feito à mão, então não há limite de vagas. Cobrada no dia em que assina;
 * a primeira mensalidade é reembolsável em até refundDays dias, pedindo pelo portal ou por e-mail.
 * noticeDays vale só para as reservas do modelo anterior (cartão guardado, US$ 0 até o lançamento).
 */
export const FOUNDING_TERMS = { noticeDays: 7, refundDays: 14 } as const;
export const FOUNDING_TERMS_ANCHOR = "founding-customers";

/** Onde o assinante cancela, troca o cartão e vê as faturas sozinho (portal do Stripe, link por e-mail). */
export const BILLING_PATH = "/billing";

/**
 * O funil do Monitor, em três partes:
 *   1. FOUNDING_HOW_STEPS: do teste grátis ao monitor ligado, sem ninguém no meio.
 *   2. FOUNDING_PERKS_NOW: o que a assinatura dá a partir do dia em que a pessoa assina.
 *   3. FOUNDING_PERKS_LAUNCH: o que está em desenvolvimento e entra no mesmo preço (sem data).
 * O card da home e a página /founding leem daqui.
 */
export const FOUNDING_HOW_STEPS = [
  "Run the free check on your app's URL. It takes one to two minutes and gives you a report.",
  "On the report, turn on the daily monitor with your email and pay by card through Stripe.",
  "Every day Pearcrow re-runs the check and emails you only when something NEW breaks.",
] as const;

export const FOUNDING_HOW_STEPS_PT = [
  "Faça o teste grátis na URL do seu app. Leva um a dois minutos e gera um relatório.",
  "No relatório, ligue o monitor diário com seu e-mail e pague no cartão pelo Stripe.",
  "Todo dia a Pearcrow roda o teste de novo e te avisa por e-mail só quando algo NOVO quebra.",
] as const;

export const FOUNDING_PERKS_NOW = [
  "The agent uses your public screens every day and finds pages that fail, buttons that break, broken links, JavaScript errors, failed requests and common security mistakes",
  "An email only when a NEW problem shows up, compared with the previous day",
  "Up to 3 apps monitored with the same email, on one subscription",
  "After your first 30 days and second payment, AI fixes on GitHub: connect a repository, and Pearcrow fixes the problems from your report, opens a pull request and merges it when your checks pass (security fixes wait for your review)",
  "Cancel yourself anytime, in two clicks, from the billing page",
] as const;

export const FOUNDING_PERKS_NOW_PT = [
  "O agente usa as suas telas públicas todo dia e acha páginas que falham, botões que quebram, links quebrados, erros de JavaScript, requisições que falham e erros comuns de segurança",
  "Um e-mail só quando aparece um problema NOVO, comparado com o dia anterior",
  "Até 3 apps monitorados com o mesmo e-mail, numa assinatura só",
  "Depois dos primeiros 30 dias e da segunda mensalidade, correções com IA no GitHub: conecte um repositório e a Pearcrow corrige os problemas do relatório, abre um pull request e faz o merge quando os seus checks passarem (as de segurança esperam a sua revisão)",
  "Cancele sozinho quando quiser, em dois cliques, na página de assinatura",
] as const;

export const FOUNDING_PERKS_LAUNCH = [
  "The area behind the login in the daily monitor, with a test account",
  "More frequent checks, read-only by default",
  "Each run compared with your last working version",
] as const;

export const FOUNDING_PERKS_LAUNCH_PT = [
  "A área com login no monitor diário, com uma conta de teste",
  "Verificações mais frequentes, só leitura por padrão",
  "Cada execução comparada com a última versão que funcionava",
] as const;

/**
 * Por que US$ 19 enquanto o produto ainda está no começo (só páginas públicas hoje; login e o resto vêm depois).
 * A home, a página /founding e a oferta no relatório leem daqui.
 * O preço travado é promessa dos termos (/terms): nunca migrar assinaturas ativas para um preço novo do Stripe;
 * um preço novo vale só para quem assinar depois.
 */
/**
 * O preço de fundador tem prazo: quem assinar até FOUNDING_PRICE_ENDS fica com US$ 19 enquanto seguir assinando;
 * depois disso, quem assinar paga FOUNDING_NEXT_PRICE. Na data, criar o preço novo no Stripe (sem migrar ninguém)
 * e trocar STRIPE_FOUNDING_CUSTOMERS_PRICE_ID.
 */
export const FOUNDING_PRICE_ENDS = { iso: "2027-01-31", en: "January 31, 2027", pt: "31 de janeiro de 2027" } as const;
export const FOUNDING_NEXT_PRICE = "US$ 49";
export const FOUNDING_DEADLINE_NOTE = `Founding price until ${FOUNDING_PRICE_ENDS.en}. After that, new subscribers pay ${FOUNDING_NEXT_PRICE}/month. Subscribe before and you keep US$ 19 for as long as you stay subscribed.`;
export const FOUNDING_DEADLINE_NOTE_PT = `Preço de fundador até ${FOUNDING_PRICE_ENDS.pt}. Depois disso, quem assinar paga ${FOUNDING_NEXT_PRICE}/mês. Assine antes e fique com US$ 19 enquanto seguir assinando.`;

export const FOUNDING_PRICE_WHY_TITLE = `Why US$ 19 until ${FOUNDING_PRICE_ENDS.en}`;
export const FOUNDING_PRICE_WHY_TITLE_PT = `Por que US$ 19 até ${FOUNDING_PRICE_ENDS.pt}`;

export const FOUNDING_PRICE_WHY = [
  "Under US$ 6.50 per app: one subscription covers up to 3 apps.",
  "It replaces opening every page on desktop and phone after each deploy, every day, and comparing with yesterday.",
  `Founding price: on ${FOUNDING_PRICE_ENDS.en} it goes up to ${FOUNDING_NEXT_PRICE}/month for new subscribers. Yours stays US$ 19 while you stay subscribed, including login flows and more frequent checks when they launch.`,
  "Bought the full report? Subscribe within 14 days and it counts as credit: your first month is free.",
  `Low risk: your first payment is refundable on request within ${FOUNDING_TERMS.refundDays} days, and you cancel yourself anytime.`,
] as const;

export const FOUNDING_PRICE_WHY_PT = [
  "Menos de US$ 6,50 por app: uma assinatura cobre até 3 apps.",
  "Substitui abrir cada página no computador e no celular depois de cada deploy, todo dia, e comparar com ontem.",
  `Preço de fundador: em ${FOUNDING_PRICE_ENDS.pt} ele sobe para ${FOUNDING_NEXT_PRICE}/mês para quem assinar depois. O seu fica em US$ 19 enquanto você seguir assinando, inclusive quando entrarem os fluxos com login e as verificações mais frequentes.`,
  "Comprou o relatório completo? Assinando em até 14 dias, o valor dele vira crédito: o primeiro mês sai de graça.",
  `Risco baixo: a primeira mensalidade é reembolsável a pedido em até ${FOUNDING_TERMS.refundDays} dias, e você cancela sozinho quando quiser.`,
] as const;

/** A âncora de "Como funciona" na página /founding (o nome antigo, "free-check", segue valendo em links antigos). */
export const FREE_CHECK_ANCHOR = "free-check";

/** Onde mora o núcleo open source. */
export const STILLWORKS_URL = "https://github.com/valmirjunior2109-spec/stillworks";

/** O link do stillworks a partir do site, com a origem marcada (utm_content diz de qual botão veio). */
export function stillworksLink(content: string): string {
  return `${STILLWORKS_URL}?${new URLSearchParams({ utm_source: "publishub", utm_medium: "site", utm_campaign: "stillworks", utm_content: content })}`;
}

/** A página dedicada do Founding Customers (/founding e /pt/founding). */
export const FOUNDING_PATH = "/founding";

/**
 * Uma oferta só durante a validação (2026-12-18): o teste grátis e o relatório completo pago. O Monitor (US$ 19/mês),
 * o teste de cadastro e os convites para o stillworks saem das páginas de venda enquanto isto for false; o código,
 * as rotas (/founding, /billing, /monitor) e as assinaturas continuam funcionando. Volta a true quando o relatório validar.
 */
export const MONITOR_ON_SALE = false;

/**
 * O Plano Fundador (o mesmo preço de US$ 19/mês do Monitor), à venda para quem quer pagar antes de testar: hoje dá o
 * Monitor diário; os itens do roadmap em desenvolvimento entram no mesmo preço. Aparece no card de preços, no roadmap
 * e no convite final da home, e a oferta do Monitor volta ao relatório (é por ela que o assinante liga o monitor).
 * Fora de venda desde 2026-12-23: uma oferta só, o relatório completo em pagamento único, até a ideia validar. Com false,
 * /founding e /founding/checkout levam para os preços da home; /billing, /monitor e o webhook seguem funcionando.
 */
export const FOUNDING_PLAN_ON_SALE = false;

/**
 * Desde 2026-12-30 a Pearcrow é o monitoramento contínuo: o relatório do teste sai inteiro de graça e o monitor diário
 * é grátis para FREE_MONITORS_PER_EMAIL app por e-mail. Com true, nada abre o Checkout do relatório nem do monitor.
 */
export const REPORT_FREE: boolean = true;
export const MONITOR_FREE: boolean = true;
export const FREE_MONITORS_PER_EMAIL = 1;

/** O preço previsto do Cloud (erros de todos os visitantes, histórico e alertas). Ainda não existe: a home só guarda o e-mail de quem quer. */
export const PRO_PRICE = "US$ 19";

export const PAYMENT_SUCCESS_PATH = "/payment/success";
export const PRICING_ANCHOR = "pricing";

export interface FoundingPrice {
  /** em centavos */
  amount: number;
  currency: string;
  // day, week, month ou year (o Stripe pode acrescentar outros no futuro)
  interval: string;
  intervalCount: number;
}

/** "$29" e "/month" (ou "/3 months"), no formato de quem lê em inglês. */
const INTERVAL_PT: Record<string, [string, string]> = { day: ["dia", "dias"], week: ["semana", "semanas"], month: ["mês", "meses"], year: ["ano", "anos"] };

export function formatFoundingPrice(price: FoundingPrice, locale: "en" | "pt" = "en"): { amount: string; per: string } {
  const amount = new Intl.NumberFormat(locale === "pt" ? "pt-BR" : "en-US", {
    style: "currency",
    currency: price.currency.toUpperCase(),
    minimumFractionDigits: price.amount % 100 === 0 ? 0 : 2,
  }).format(price.amount / 100);
  if (locale === "pt") {
    const [one, many] = INTERVAL_PT[price.interval] ?? [price.interval, price.interval];
    return { amount, per: price.intervalCount === 1 ? `/${one}` : `/${price.intervalCount} ${many}` };
  }
  const per = price.intervalCount === 1 ? `/${price.interval}` : `/${price.intervalCount} ${price.interval}s`;
  return { amount, per };
}
