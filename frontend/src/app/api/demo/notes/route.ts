import { errorJson } from "@/lib/server/request";

export const runtime = "nodejs";

/** A API de notas do app de demonstração (/demo/bugs): recusa sempre, como uma chave que ficou de fora do deploy. */
export async function GET() {
  return errorJson("Invalid API key.", 401, "DEMO_UNAUTHORIZED");
}
