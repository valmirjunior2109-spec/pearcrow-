import { syncUser, userOf } from "@/lib/server/billing";
import { ConfigError } from "@/lib/server/db";
import { crossSite, errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";

/** POST → copies the person's plan from Stripe now: on the way back from checkout, before the webhook, or if one was missed. */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  try {
    const user = await userOf(request);
    if (!user) return errorJson("Please sign in again.", 401, "UNAUTHORIZED");
    await syncUser(user.id);
    return json({ synced: true });
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("Payments aren't available right now.", 503, "NOT_CONFIGURED");
    console.error("billing sync failed", error instanceof Error ? error.message : error);
    return errorJson("We couldn't check your plan. Please try again.", 502, "SYNC_ERROR");
  }
}
