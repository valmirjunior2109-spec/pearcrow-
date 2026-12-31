import { emailCloudLinks } from "@/lib/server/cloud";
import { clientIp, EMAIL_RE, errorJson, hashIp, json } from "@/lib/server/request";
import { crossSite, readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";

const MAX_PER_WINDOW = 5;
const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();

/** POST { email, locale } → { status: "sent" } sempre: não revela se o e-mail é cliente. O link só chega na caixa dele. */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const body = await readJson(request, 1024);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !EMAIL_RE.test(email)) return errorJson("Enter a valid email address, like you@company.com.", 400, "INVALID_EMAIL");
  const ip = hashIp(clientIp(request));
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return errorJson("Too many attempts from this network. Please try again later.", 429, "RATE_LIMITED");
  hits.set(ip, [...recent, now]);
  try {
    await emailCloudLinks(email, body?.locale === "pt" ? "pt" : "en");
    return json({ status: "sent" });
  } catch (error) {
    console.error("cloud link failed", error);
    return errorJson("We couldn't send the link. Please try again.", 500, "BILLING_ERROR");
  }
}
