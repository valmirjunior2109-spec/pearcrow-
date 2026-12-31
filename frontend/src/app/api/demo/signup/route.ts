import { errorJson, json } from "@/lib/server/request";
import { readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";

/**
 * O "backend" do app de demonstração (/demo): não grava nada. ?v=broken devolve 500, como um cadastro
 * quebrado de verdade; ?v=field recusa o e-mail (422, o campo vem na resposta), como uma validação errada;
 * senão confere os campos e devolve 200.
 */
export async function POST(request: Request) {
  const body = await readJson(request, 2048);
  const variant = new URL(request.url).searchParams.get("v");
  if (variant === "broken") return errorJson("Database connection failed.", 500, "DEMO_BROKEN");
  if (variant === "field") return errorJson("Email address is invalid.", 422, "EMAIL_INVALID");
  if (!body || typeof body.email !== "string" || typeof body.password !== "string" || body.password.length < 8 || body.terms !== "on") {
    return errorJson("Fill in every field.", 422, "INVALID");
  }
  return json({ ok: true });
}
