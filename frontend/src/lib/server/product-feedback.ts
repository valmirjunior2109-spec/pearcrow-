import { redactProse } from "@/lib/check/redact";
import {
  FEEDBACK_AREAS,
  FEEDBACK_CATEGORIES,
  FEEDBACK_SCREENS,
  FEEDBACK_SEVERITIES,
  PRODUCT_CONTEXT_MAX,
  PRODUCT_MESSAGE_MAX,
  PRODUCT_MIN_FILL_MS,
  type FeedbackArea,
  type FeedbackCategory,
  type FeedbackScreen,
  type FeedbackSeverity,
} from "@/lib/product-feedback";
import { sign } from "./request";
import { UUID_RE } from "./db";

/** A validação do feedback do produto. O servidor não confia em nada do navegador: campo desconhecido ou grande demais é recusado. */

export interface ProductFeedback {
  id: string;
  category: FeedbackCategory;
  rating: number | null;
  message: string | null;
  context: string | null;
  severity: FeedbackSeverity | null;
  area: FeedbackArea;
  screen: FeedbackScreen | null;
}

type Parsed = { ok: true; value: ProductFeedback } | { ok: false; message: string; code: string };

const COMMON = ["id", "category", "message", "area", "screen", "website", "elapsedMs"];
const EXTRA: Record<FeedbackCategory, string[]> = {
  experience: ["rating"],
  problem: ["context", "severity"],
  suggestion: ["context"],
  general: [],
};

/** Texto simples: sem caracteres de controle, sem os que invertem a direção do texto e sem surrogates soltos; as quebras de linha ficam. */
function cleanProse(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, " ")
    .replace(/[\u202a-\u202e\u2066-\u2069]|\p{Surrogate}/gu, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** null = vazio; false = inválido ou longo demais (nunca corta em silêncio o que a pessoa escreveu). */
function prose(value: unknown, max: number): string | null | false {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return false;
  const text = cleanProse(value);
  if (text.length > max) return false;
  // tira e-mails, tokens e chaves que a pessoa colou sem querer, antes de gravar ou encaminhar
  return redactProse(text).slice(0, max) || null;
}

const fail = (message: string, code: string): Parsed => ({ ok: false, message, code });

export function parseProductFeedback(body: Record<string, unknown>): Parsed {
  const category = FEEDBACK_CATEGORIES.find((c) => c.value === body.category)?.value;
  if (!category) return fail("Choose what kind of feedback this is.", "INVALID_CATEGORY");
  if (Object.keys(body).some((key) => !COMMON.includes(key) && !EXTRA[category].includes(key))) return fail("Something in that request isn't supported.", "BAD_REQUEST");

  // a armadilha que só robô preenche, e o tempo mínimo
  if (body.website !== undefined && body.website !== "") return fail("We couldn't send your feedback. Please try again.", "REJECTED");
  if (typeof body.elapsedMs !== "number") return fail("Something in that request isn't supported.", "BAD_REQUEST");
  if (body.elapsedMs < PRODUCT_MIN_FILL_MS) return fail("That was fast. Please wait a second and try again.", "TOO_FAST");
  if (typeof body.id !== "string" || !UUID_RE.test(body.id)) return fail("Something in that request isn't supported.", "BAD_REQUEST");

  let rating: number | null = null;
  if (category === "experience") {
    if (!Number.isInteger(body.rating) || (body.rating as number) < 1 || (body.rating as number) > 5) return fail("Choose a rating from 1 to 5 stars.", "INVALID_RATING");
    rating = body.rating as number;
  }

  const message = prose(body.message, PRODUCT_MESSAGE_MAX);
  if (message === false) return fail(`Please keep it under ${PRODUCT_MESSAGE_MAX.toLocaleString("en-US")} characters.`, "INVALID_MESSAGE");
  if (!message && category !== "experience") return fail("Please write a sentence or two.", "INVALID_MESSAGE");
  const context = prose(body.context, PRODUCT_CONTEXT_MAX);
  if (context === false) return fail(`Please keep the extra details under ${PRODUCT_CONTEXT_MAX.toLocaleString("en-US")} characters.`, "INVALID_CONTEXT");

  const severity = FEEDBACK_SEVERITIES.find((s) => s.value === body.severity)?.value ?? null;
  if (body.severity !== undefined && !severity) return fail("Choose a severity from the list.", "INVALID_SEVERITY");

  const area = typeof body.area === "string" && Object.hasOwn(FEEDBACK_AREAS, body.area) ? (body.area as FeedbackArea) : "other";
  const screen = FEEDBACK_SCREENS.find((s) => s === body.screen) ?? null;
  return { ok: true, value: { id: body.id.toLowerCase(), category, rating, message, context, severity, area, screen } };
}

/**
 * A chave do limite de envios: um HMAC do IP que muda a cada hora. Não é o hashIp das outras tabelas de propósito:
 * com o mesmo hash daria para ligar um feedback anônimo a um e-mail da lista de espera.
 */
export function feedbackRateKey(ip: string, now = Date.now()): string {
  return sign(`product-feedback:${Math.floor(now / 3_600_000)}`, ip);
}

/** Lê o corpo como JSON e para no limite, sem carregar o resto na memória. */
export async function readLimitedJson(request: Request, maxBytes: number): Promise<{ status: "ok"; body: Record<string, unknown> } | { status: "too_large" | "invalid" }> {
  if (Number(request.headers.get("content-length")) > maxBytes) return { status: "too_large" };
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    const reader = request.body?.getReader();
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { status: "too_large" };
      }
      chunks.push(value);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
    if (body && typeof body === "object" && !Array.isArray(body)) return { status: "ok", body: body as Record<string, unknown> };
  } catch {
    // corpo cortado ou JSON quebrado
  }
  return { status: "invalid" };
}
