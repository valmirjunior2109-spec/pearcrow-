import { cloudDashboard, cloudPortalFor, resolveIssue, rotateCloudLink, setCloudAlerts, validCloudToken } from "@/lib/server/cloud";
import { UUID_RE } from "@/lib/server/db";
import { errorJson, json } from "@/lib/server/request";
import { crossSite, readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };
const denied = () => errorJson("This link isn't valid.", 404, "NOT_FOUND");

/** GET com x-cloud-token → { app, issues }: o painel. */
export async function GET(request: Request, { params }: Context) {
  const { id } = await params;
  try {
    if (!(await validCloudToken(id, request.headers.get("x-cloud-token")))) return denied();
    const data = await cloudDashboard(id);
    return data ? json(data) : denied();
  } catch (error) {
    console.error("cloud dashboard failed", error);
    return errorJson("We couldn't load your dashboard. Please try again.", 500, "CLOUD_ERROR");
  }
}

/** POST com x-cloud-token: { action: "resolve" | "reopen", issue } · { action: "alerts", on } · { action: "portal" } → { url } · { action: "new_link" } → { sent }. */
export async function POST(request: Request, { params }: Context) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const { id } = await params;
  const body = await readJson(request, 1024);
  try {
    if (!(await validCloudToken(id, request.headers.get("x-cloud-token")))) return denied();
    if ((body?.action === "resolve" || body?.action === "reopen") && typeof body.issue === "string" && UUID_RE.test(body.issue)) {
      await resolveIssue(id, body.issue, body.action === "resolve");
      return json({ ok: true });
    }
    if (body?.action === "alerts" && typeof body.on === "boolean") {
      await setCloudAlerts(id, body.on);
      return json({ ok: true });
    }
    if (body?.action === "portal") {
      const url = await cloudPortalFor(id);
      return url ? json({ url }) : errorJson("There is no subscription here yet.", 404, "NOT_FOUND");
    }
    // o link novo vai só por e-mail, nunca nesta resposta
    if (body?.action === "new_link") return json({ sent: await rotateCloudLink(id) });
    return errorJson("Something went wrong. Please try again.", 400, "BAD_REQUEST");
  } catch (error) {
    console.error("cloud action failed", error);
    return errorJson("That didn't work. Please try again.", 500, "CLOUD_ERROR");
  }
}
