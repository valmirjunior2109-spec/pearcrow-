/** O que o site inteiro precisa saber: nome, endereço, contato e a descrição do produto. */

export const SITE_NAME = "Pearcrow";
// .trim(): um valor colado com quebra de linha no fim gerava URLs inválidas (o Stripe recusava o success_url)
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://pearcrow.com").replace(/\/+$/, "");
// fixo no código: uma variável antiga na Vercel mantinha o e-mail do domínio anterior no site
export const SUPPORT_EMAIL = "pearcrowapp@gmail.com";

/** A descrição padrão (metadata, Open Graph e X) das páginas que não têm a própria. */
export const SITE_DESCRIPTION = "Pearcrow tells you your AI-built app broke before your users do. A free check opens your app in a real browser and finds broken pages, failed requests, JavaScript crashes and common security mistakes; the Monitor (US$ 19/month) runs it every day and emails you when something new breaks.";

/**
 * A frase que acompanha o nome. "Pearcrow" sozinho não diz o que o produto faz,
 * então o nome aparece com esta frase onde a pessoa ainda não conhece a marca: rodapé, prévias de link, llms.txt.
 */
export const SITE_TAGLINE = {
  en: "Know your AI-built app broke before your users do.",
  pt: "Saiba que seu app feito com IA quebrou antes dos seus usuários.",
} as const;

/**
 * A família de nomes: um nome por coisa que a pessoa usa. O motor open source é o stillworks, sempre em minúsculas
 * (é o nome do pacote no npm e do repositório).
 */
export const PRODUCT_NAMES = {
  check: "Pearcrow Check",
  monitor: "Pearcrow Monitor",
  engine: "stillworks",
} as const;
