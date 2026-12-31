import { NextResponse } from "next/server";
import { FIX_KEY_COOKIE, fixJobForKey, setInstallations } from "@/lib/server/fix";
import { userInstallations, verifyState } from "@/lib/server/github";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

/**
 * A volta do GitHub (Callback URL do GitHub App, com "Request user authorization (OAuth) during installation").
 * ?code&state[&installation_id]: troca o code pelo token da pessoa e guarda só as instalações a que ELA tem acesso,
 * para ninguém apontar a Pearcrow para o repositório de outra pessoa colando um installation_id.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const jobId = verifyState(url.searchParams.get("state"));
  const code = url.searchParams.get("code");
  if (!jobId) return NextResponse.redirect(`${SITE_URL}/?fix=expired`, 303);
  const cookieName = FIX_KEY_COOKIE(jobId);
  const key = request.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1) ?? null;
  const job = await fixJobForKey(jobId, key ? decodeURIComponent(key) : null);
  if (!job) return NextResponse.redirect(`${SITE_URL}/?fix=expired`, 303);
  const page = `${SITE_URL}${job.locale === "pt" ? "/pt" : ""}/fix/${job.id}?k=${encodeURIComponent(key!)}`;
  if (!code) return NextResponse.redirect(`${page}&github=missing_code`, 303);
  try {
    const { login, installationIds } = await userInstallations(code);
    await setInstallations(job, login, installationIds);
    const response = NextResponse.redirect(installationIds.length ? page : `${page}&github=no_installation`, 303);
    response.cookies.delete({ name: cookieName, path: "/api/github" });
    return response;
  } catch (error) {
    console.error("github callback failed", jobId, error);
    return NextResponse.redirect(`${page}&github=error`, 303);
  }
}
