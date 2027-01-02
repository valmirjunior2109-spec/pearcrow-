import { startCloudProject } from "@/lib/server/cloud";
import { ConfigError } from "@/lib/server/db";
import { clientIp, errorJson, hashIp, json } from "@/lib/server/request";
import { cleanAppUrl, cleanText, crossSite, readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";

const MAX_PER_WINDOW = 6;
const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();

/** POST { url, locale, website } → { id, token } do painel de um projeto grátis, sem e-mail nem cartão. */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const body = await readJson(request, 4096);
  if (!body || cleanText(body.website, 200)) return errorJson("Something went wrong. Please try again.", 400, "BAD_REQUEST");
  const appUrl = cleanAppUrl(body.url);
  if (!appUrl) return errorJson("Enter your app's public address, like myapp.vercel.app.", 400, "INVALID_URL");

  const ip = hashIp(clientIp(request));
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return errorJson("Too many attempts from this network. Please try again later.", 429, "RATE_LIMITED");
  hits.set(ip, [...recent, now]);

  try {
    return json(await startCloudProject(appUrl, body.locale === "pt" ? "pt" : "en"));
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("This isn't available right now.", 503, "NOT_CONFIGURED");
    console.error("cloud project failed", error);
    return errorJson("We couldn't create your project. Please try again.", 500, "CLOUD_ERROR");
  }
}
