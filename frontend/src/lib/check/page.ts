/**
 * Como o teste lê uma página já aberta. Só funções puras, sem navegador: dá para testar com textos.
 */

/** Tira do começo o que enfeita um erro: "Oops!", "Sorry,", "Error:", "Ops…". */
const LEAD = /^(?:\W+|oops\b|whoops\b|sorry\b|error\b|ops\b|erro\b|the\b|this\b)+/i;
const NOT_FOUND = [
  /^404\b.{0,40}$/i,
  /^(?:page |route |url )?not found\b.{0,20}$/i,
  /^page (?:could not|couldn.t|can.t|cannot) be found\b.{0,20}$/i,
  /^page (?:does not|doesn.t) exist\b.{0,20}$/i,
  /^(?:p[áa]gina )?n[ãa]o encontrad[ao]\b.{0,20}$/i,
];
/** Uma tela de erro é curta. Um artigo chamado "404 explained" não é. */
const ERROR_SCREEN_MAX = 3000;

const saysNotFound = (text: string) => {
  const clean = text.replace(/\s+/g, " ").trim().replace(LEAD, "");
  return NOT_FOUND.some((pattern) => pattern.test(clean));
};

/**
 * A página mostra um "404 / não encontrado"? SPAs (Vite, React Router, os modelos do Lovable) respondem 200 e
 * desenham essa tela com JavaScript, então o status HTTP não basta. Olha o título, o <h1> e o começo do texto.
 */
export function isNotFoundScreen({ title, heading, body, bodyLength }: { title: string; heading: string; body: string; bodyLength: number }): boolean {
  if (bodyLength > ERROR_SCREEN_MAX) return false;
  // "Page not found | My app", "My app - 404"
  if (title.split(/\s[|–—·:-]\s/).some(saysNotFound)) return true;
  return saysNotFound(heading) || /^\s*404\b/.test(body);
}

/**
 * O React avisa que o HTML do servidor não bateu com o do navegador (data, fuso, extensão) e redesenha a
 * página sozinho. Quem visita quase nunca percebe: é um aviso, não um crash.
 */
export function isHydrationError(message: string): boolean {
  if (/Minified React error #(?:418|422|423|425)\b/.test(message)) return true;
  return /hydrat/i.test(message) && /fail|mismatch|did ?n.t match|did not match|error while hydrating/i.test(message);
}
