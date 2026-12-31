import { claimCloudSession } from "@/lib/server/cloud";
import { errorJson, json } from "@/lib/server/request";
import { crossSite, readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";

/** POST { session } na volta do Stripe Checkout → { token } do painel, só para uma sessão paga deste app e do último dia. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const { id } = await params;
  const body = await readJson(request, 1024);
  try {
    const token = await claimCloudSession(id, body?.session);
    return token ? json({ token }) : errorJson("We couldn't confirm this payment. Use the link we sent by email.", 404, "NOT_FOUND");
  } catch (error) {
    console.error("cloud claim failed", error);
    return errorJson("We're still confirming your payment. Please try again in a moment.", 502, "CLOUD_ERROR");
  }
}
