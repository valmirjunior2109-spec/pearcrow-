import { db, UUID_RE } from "@/lib/server/db";
import { UNSUBSCRIBE } from "@/lib/server/digest";
import { errorJson, json, verifySignature } from "@/lib/server/request";

export const runtime = "nodejs";

/**
 * POST ?a=<agency>&s=<signature> → turns the weekly email off. Used by the button on /unsubscribe and by the mail apps'
 * one-click unsubscribe (RFC 8058). Only POST: a link scanner opening the address changes nothing.
 */
export async function POST(request: Request) {
  const params = new URL(request.url).searchParams;
  const agency = params.get("a") ?? "";
  if (!UUID_RE.test(agency) || !verifySignature(UNSUBSCRIBE, agency, params.get("s"))) return errorJson("This link isn't valid.", 400, "INVALID_LINK");
  try {
    const { error } = await db().from("agencies").update({ weekly_email: false }).eq("id", agency);
    if (error) throw new Error(error.message);
    return json({ unsubscribed: true });
  } catch (error) {
    console.error("unsubscribe failed", error instanceof Error ? error.message : error);
    return errorJson("We couldn't save that. Please try again.", 500, "UNSUBSCRIBE_ERROR");
  }
}
