import { NextResponse } from "next/server";
import { verifySignature } from "@/lib/server/request";
import { createSetting } from "@/lib/server/settings";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

/**
 * A volta do GitHub depois de criar o app pelo manifesto (?code&state). O state assinado e com validade de 15 minutos
 * só sai de POST /api/admin/github-app (só o admin). O code vale uma vez e por 1 hora: vira as credenciais do app.
 * Grava só se ainda não existe app (um segundo app nunca sobrescreve o primeiro).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const [expires, mac] = (url.searchParams.get("state") ?? "").split(".");
  const back = (result: string) => NextResponse.redirect(`${SITE_URL}/admin?github_app=${result}`, 303);
  if (!code || !/^[A-Za-z0-9_-]{1,100}$/.test(code) || !expires || !verifySignature("github-app-manifest", expires, mac) || Number(expires) < Date.now()) return back("expired");
  try {
    const response = await fetch(`https://api.github.com/app-manifests/${code}/conversions`, {
      method: "POST",
      headers: { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "pearcrow-fix" },
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("github manifest conversion failed", response.status, (await response.text().catch(() => "")).slice(0, 200));
      return back("error");
    }
    const app = (await response.json()) as { id: number; slug: string; pem: string; client_id: string; client_secret: string; html_url: string };
    const saved = await createSetting("github_app", { id: app.id, slug: app.slug, pem: app.pem, client_id: app.client_id, client_secret: app.client_secret, html_url: app.html_url });
    return back(saved ? "created" : "exists");
  } catch (error) {
    console.error("github manifest callback failed", error);
    return back("error");
  }
}
