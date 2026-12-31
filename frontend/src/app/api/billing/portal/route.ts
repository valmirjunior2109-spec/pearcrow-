import { portalUrl, userOf } from "@/lib/server/billing";
import { ConfigError } from "@/lib/server/db";
import { crossSite, errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";

/** POST → { url } of the Stripe page to change the card, see invoices and cancel. */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  try {
    const user = await userOf(request);
    if (!user) return errorJson("Please sign in again.", 401, "UNAUTHORIZED");
    const url = await portalUrl(user.id);
    return url ? json({ url }) : errorJson("There is no plan on this account yet.", 404, "NO_PLAN");
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("Payments aren't available right now.", 503, "NOT_CONFIGURED");
    console.error("billing portal failed", error instanceof Error ? error.message : error);
    return errorJson("We couldn't open the billing page. Please try again.", 502, "PORTAL_ERROR");
  }
}
