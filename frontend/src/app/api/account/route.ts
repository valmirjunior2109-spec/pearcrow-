import { cancelNow } from "@/lib/server/billing";
import { ConfigError, db } from "@/lib/server/db";
import { bearer, crossSite, errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";

/** DELETE (with the session token) → cancels the plan and deletes the signed-in user. The agency and all its rows go with it (on delete cascade). */
export async function DELETE(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const token = bearer(request);
  if (!token) return errorJson("Please sign in again.", 401, "UNAUTHORIZED");
  try {
    const { data, error } = await db().auth.getUser(token);
    if (error || !data.user) return errorJson("Your session has expired. Please sign in again.", 401, "UNAUTHORIZED");
    // first the plan: if Stripe doesn't confirm, the account stays
    await cancelNow(data.user.id);
    const deleted = await db().auth.admin.deleteUser(data.user.id);
    if (deleted.error) throw deleted.error;
    return json({ deleted: true });
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("This isn't available right now.", 503, "NOT_CONFIGURED");
    console.error("account deletion failed", error instanceof Error ? error.message : error);
    return errorJson("We couldn't delete the account. Please try again.", 500, "ACCOUNT_ERROR");
  }
}
