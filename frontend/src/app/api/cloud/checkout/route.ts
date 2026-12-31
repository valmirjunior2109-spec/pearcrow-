import { createCloudCheckout } from "@/lib/server/cloud";
import { ConfigError } from "@/lib/server/db";
import { clientIp, EMAIL_RE, errorJson, hashIp, json } from "@/lib/server/request";
import { cleanAppUrl, cleanText, cleanUtm, crossSite, readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";

const MAX_PER_WINDOW = 8;
const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();

/** POST { email, url, locale, utm, website } → { url } do Stripe Checkout do Pearcrow Cloud. */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const body = await readJson(request, 4096);
  if (!body || cleanText(body.website, 200)) return errorJson("Something went wrong. Please try again.", 400, "BAD_REQUEST");
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !EMAIL_RE.test(email)) return errorJson("Enter a valid email address, like you@company.com.", 400, "INVALID_EMAIL");
  const appUrl = cleanAppUrl(body.url);
  if (!appUrl) return errorJson("Enter your app's public address, like myapp.vercel.app.", 400, "INVALID_URL");

  const ip = hashIp(clientIp(request));
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return errorJson("Too many attempts from this network. Please try again later.", 429, "RATE_LIMITED");
  hits.set(ip, [...recent, now]);

  try {
    return json({ url: await createCloudCheckout({ email, appUrl, locale: body.locale === "pt" ? "pt" : "en", utm: cleanUtm(body.utm) }) });
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("Payments aren't available right now.", 503, "NOT_CONFIGURED");
    console.error("cloud checkout failed", error);
    return errorJson("Payments aren't available right now. Please try again in a moment.", 502, "CHECKOUT_ERROR");
  }
}
