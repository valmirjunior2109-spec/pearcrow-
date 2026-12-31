/**
 * Removes emails, tokens, keys, ids and query values from text a person typed (the Feedback button), before it is saved
 * or forwarded: people paste an address with a token in it without noticing.
 */

const REDACTED = "[redacted]";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const JWT = /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/g;
const KEY_VALUE = /\b(api[_-]?key|apikey|access[_-]?token|authorization|password|passwd|secret|session|cookie|token|signature)(["']?\s*[:=]\s*["']?)[^\s"'&,;}]+/gi;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
/** 24 ou mais caracteres seguidos de letras e números misturados: chave, hash ou token. */
const LONG_SECRET = /\b(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{24,}\b/g;

function redactQuery(_match: string, query: string): string {
  if (!query) return "?";
  const parts = query.split("&").map((part) => {
    const [key] = part.split("=");
    return key ? `${key}=…` : "…";
  });
  return `?${parts.join("&")}`;
}

/** Como BEARER, mas pede um número no valor: num texto comum, "basic functionality" não é uma credencial. */
const BEARER_PROSE = /\b(bearer|basic|token)\s+(?=[A-Za-z._~+/=-]*\d)[A-Za-z0-9._~+/=-]{8,}/gi;
/** Só uma query com nome=valor: num texto comum, "?" costuma ser só uma pergunta. */
const QUERY_PROSE = /\?([^\s#)"'<>?=]+=[^\s#)"'<>]*)/g;

/** O mesmo que redact, para um texto que uma pessoa escreveu (o feedback): sem estragar frases comuns. */
export function redactProse(text: string): string {
  return text
    .replace(QUERY_PROSE, redactQuery)
    .replace(JWT, REDACTED)
    .replace(BEARER_PROSE, (_m, kind: string) => `${kind} ${REDACTED}`)
    .replace(KEY_VALUE, (_m, key: string, sep: string) => `${key}${sep}${REDACTED}`)
    .replace(EMAIL, "[email]")
    .replace(UUID, ":id")
    .replace(LONG_SECRET, REDACTED);
}
