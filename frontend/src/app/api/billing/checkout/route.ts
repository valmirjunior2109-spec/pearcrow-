import { startCheckout, userOf } from "@/lib/server/billing";
import { ConfigError } from "@/lib/server/db";
import { crossSite, errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";

/** POST { trial } → { url } of the Stripe checkout. */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  try {
    const user = await userOf(request);
    if (!user?.email) return errorJson("Please sign in again.", 401, "UNAUTHORIZED");
    const body = (await request.json().catch(() => null)) as { trial?: unknown } | null;
    const result = await startCheckout(user, body?.trial === true);
    if ("url" in result) return json(result);
    if (result.refused === "TRIAL_USED") return errorJson("This email has already used its free trial. You can subscribe now.", 409, "TRIAL_USED");
    return errorJson("You already have a plan.", 409, "ALREADY_SUBSCRIBED");
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("Payments aren't available right now.", 503, "NOT_CONFIGURED");
    console.error("checkout failed", error instanceof Error ? error.message : error);
    return errorJson("We couldn't open the checkout. Please try again.", 502, "CHECKOUT_ERROR");
  }
}
