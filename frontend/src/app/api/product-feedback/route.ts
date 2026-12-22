import { after } from "next/server";
import { db } from "@/lib/server/db";
import { emailOwner } from "@/lib/server/notify";
import { feedbackRateKey, parseProductFeedback, readLimitedJson, type ProductFeedback } from "@/lib/server/product-feedback";
import { clientIp, errorJson, json } from "@/lib/server/request";
import { crossSite } from "@/lib/server/waitlist";
import { FEEDBACK_AREAS, FEEDBACK_CATEGORIES } from "@/lib/product-feedback";

export const runtime = "nodejs";

/** O maior feedback válido (6.000 caracteres de até 3 bytes) mais uma folga. */
const MAX_BYTES = 24_576;
/** Envios por conexão por hora, e o teto do site inteiro (robôs que trocam de IP). */
const MAX_PER_HOUR = 5;
const MAX_TOTAL_PER_HOUR = 300;

/** A cópia por e-mail para o fundador. O banco é a cópia que vale: se o e-mail falhar, o feedback continua no /admin. */
function forward(entry: ProductFeedback): Promise<boolean> {
  const label = FEEDBACK_CATEGORIES.find((c) => c.value === entry.category)!.label;
  const fields: [string, string][] = [["Category", label]];
  if (entry.rating) fields.push(["Rating", `${entry.rating} of 5`]);
  if (entry.severity) fields.push(["Severity", entry.severity]);
  fields.push(["Area", FEEDBACK_AREAS[entry.area]], ["Screen", entry.screen ?? "(unknown)"], ["Id", entry.id]);
  return emailOwner({
    subject: `Product feedback: ${label}${entry.rating ? ` · ${entry.rating}/5` : ""}${entry.severity ? ` · ${entry.severity}` : ""}`,
    fields,
    body: [entry.message, entry.context].filter(Boolean).join("\n\n---\n\n") || null,
  });
}

/**
 * POST { id, category, rating?, message?, context?, severity?, area, screen, elapsedMs, website } → { status: "received" } (201).
 * Grava em public.product_feedback, sem nada que identifique a pessoa. O mesmo id de novo responde 200 e não grava outra linha.
 * Erros: 400 (campos inválidos, robô), 403 (outro site), 413, 415, 429, 503 (não gravou).
 */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  // só application/json: um <form> de outro site não consegue mandar isso sem passar pelo CORS
  if (!/^application\/json\b/i.test(request.headers.get("content-type") ?? "")) return errorJson("Send your feedback as JSON.", 415, "BAD_REQUEST");

  const read = await readLimitedJson(request, MAX_BYTES);
  if (read.status === "too_large") return errorJson("That's too long to send. Please shorten it.", 413, "TOO_LARGE");
  if (read.status !== "ok") return errorJson("Send a JSON body with your feedback.", 400, "BAD_REQUEST");

  const parsed = parseProductFeedback(read.body);
  if (!parsed.ok) return errorJson(parsed.message, 400, parsed.code);
  const entry = parsed.value;

  let status: unknown;
  try {
    const { data, error } = await db().rpc("product_feedback_submit", {
      p_id: entry.id,
      p_category: entry.category,
      p_rating: entry.rating,
      p_message: entry.message,
      p_context: entry.context,
      p_severity: entry.severity,
      p_area: entry.area,
      p_screen: entry.screen,
      p_rate_key: feedbackRateKey(clientIp(request)),
      p_max_per_key: MAX_PER_HOUR,
      p_max_total: MAX_TOTAL_PER_HOUR,
    });
    if (error) throw new Error(`${error.code ?? ""} ${error.message}`.trim());
    status = data;
  } catch (error) {
    // só a mensagem: o objeto de erro do Postgres pode trazer a linha inteira, com o texto da pessoa
    console.error("product feedback save failed (has supabase/migrations/20261222000000_product_feedback.sql run?)", error instanceof Error ? error.message : "unknown");
    return errorJson("We couldn't save your feedback. Please try again in a moment.", 503, "FEEDBACK_ERROR");
  }

  if (status === "rate_limited") return errorJson("Thanks, we've received a lot of feedback this hour. Please try again later.", 429, "RATE_LIMITED");
  if (status === "duplicate") return json({ status: "received" });
  if (process.env.RESEND_API_KEY?.trim()) after(() => forward(entry));
  return json({ status: "received" }, 201);
}
