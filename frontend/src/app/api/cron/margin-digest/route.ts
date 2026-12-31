import { cronAuthorized } from "@/lib/server/cron";
import { sendDigests } from "@/lib/server/digest";
import { errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";
export const maxDuration = 300;

/** GET (Vercel cron, Mondays) → { agencies, sent, failed }. Needs CRON_SECRET and RESEND_API_KEY. */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return errorJson("Not allowed.", 401, "UNAUTHORIZED");
  if (!process.env.RESEND_API_KEY?.trim()) return errorJson("Email isn't configured.", 503, "NOT_CONFIGURED");
  try {
    return json(await sendDigests(new Date().toISOString().slice(0, 10)));
  } catch (error) {
    console.error("margin digest failed (has supabase/migrations/20261231000000_agency_margin.sql run?)", error);
    return errorJson("The digest failed.", 500, "DIGEST_ERROR");
  }
}
