import { addCloudProject, askCloudEmail, cloudDashboard, cloudPortalFor, createCloudCheckout, deleteCloudProject, resolveIssue, rotateCloudLink, setCloudAlerts, setCloudWebhook, validCloudToken } from "@/lib/server/cloud";
import { UUID_RE } from "@/lib/server/db";
import { EMAIL_RE, errorJson, json } from "@/lib/server/request";
import { cleanAppUrl, cleanUtm, crossSite, readJson } from "@/lib/server/waitlist";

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

/**
 * POST com x-cloud-token: { action: "resolve" | "reopen", issue } · { action: "alerts", on } · { action: "email", email } → { status }
 * · { action: "upgrade", utm } → { url } · { action: "portal" } → { url } · { action: "webhook", url | null } → { status }
 * · { action: "add_project", url } → { id, token } ou { status: "limit" } · { action: "delete" } → { status } · { action: "new_link" } → { sent }.
 */
export async function POST(request: Request, { params }: Context) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const { id } = await params;
  const body = await readJson(request, 2048);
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
    if (body?.action === "email") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (email.length > 254 || !EMAIL_RE.test(email)) return errorJson("Enter a valid email address, like you@company.com.", 400, "INVALID_EMAIL");
      return json({ status: await askCloudEmail(id, email) });
    }
    if (body?.action === "upgrade") {
      const url = await createCloudCheckout(id, cleanUtm(body.utm));
      return url ? json({ url }) : errorJson("You're already on Pro.", 409, "CONFLICT");
    }
    if (body?.action === "webhook" && (body.url === null || typeof body.url === "string")) return json({ status: await setCloudWebhook(id, body.url) });
    if (body?.action === "add_project") {
      const appUrl = cleanAppUrl(body.url);
      if (!appUrl) return errorJson("Enter your app's public address, like myapp.vercel.app.", 400, "INVALID_URL");
      return json((await addCloudProject(id, appUrl)) ?? { status: "limit" });
    }
    if (body?.action === "delete") return json({ status: (await deleteCloudProject(id)) ? "ok" : "subscription" });
    // o link novo vai só por e-mail, nunca nesta resposta
    if (body?.action === "new_link") {
      const sent = await rotateCloudLink(id);
      if (sent !== null) return json({ sent });
    }
    return errorJson("Something went wrong. Please try again.", 400, "BAD_REQUEST");
  } catch (error) {
    console.error("cloud action failed", error);
    return errorJson("That didn't work. Please try again.", 500, "CLOUD_ERROR");
  }
}
