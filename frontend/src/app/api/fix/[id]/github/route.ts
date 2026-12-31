import { NextResponse } from "next/server";
import { UUID_RE } from "@/lib/server/db";
import { FIX_KEY_COOKIE, fixJobForKey } from "@/lib/server/fix";
import { authorizeUrl, installUrl } from "@/lib/server/github";
import { errorJson } from "@/lib/server/request";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

/**
 * GET /api/fix/<id>/github?k=<chave>[&mode=authorize] → manda para o GitHub: instalar o app e escolher os
 * repositórios (padrão) ou só autorizar (quem já instalou). A chave fica num cookie httpOnly de 30 minutos, para o
 * callback voltar para a página do pedido sem a chave passar pelo GitHub.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  const key = url.searchParams.get("k");
  if (!UUID_RE.test(id)) return errorJson("Not found.", 404, "NOT_FOUND");
  const job = await fixJobForKey(id, key);
  if (!job || !job.paid_at) return errorJson("Not found.", 404, "NOT_FOUND");
  const target = url.searchParams.get("mode") === "authorize" ? await authorizeUrl(id, `${SITE_URL}/api/github/callback`) : await installUrl(id);
  const response = NextResponse.redirect(target, 303);
  response.cookies.set(FIX_KEY_COOKIE(id), key!, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 1800, path: "/api/github" });
  return response;
}
