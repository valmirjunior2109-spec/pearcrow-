import { UUID_RE } from "@/lib/server/db";
import { FixError, fixJobForKey, fixView, startFix } from "@/lib/server/fix";
import { errorJson, json } from "@/lib/server/request";
import { crossSite, readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";

const REPO_RE = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/;

/** POST /api/fix/<id>/start { k, repo: "owner/name" } → começa a correção (o agente roda em segundo plano). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const { id } = await params;
  const body = await readJson(request, 1024);
  if (!UUID_RE.test(id) || !body) return errorJson("Not found.", 404, "NOT_FOUND");
  const repo = typeof body.repo === "string" && REPO_RE.test(body.repo) ? body.repo : null;
  if (!repo) return errorJson("Pick a repository.", 400, "BAD_REPO");
  const job = await fixJobForKey(id, typeof body.k === "string" ? body.k : null);
  if (!job) return errorJson("Not found.", 404, "NOT_FOUND");
  try {
    return json(await fixView(await startFix(job, repo)), 202);
  } catch (error) {
    if (error instanceof FixError) return errorJson(error.message, error.code === "PAYMENT_REQUIRED" ? 402 : error.code === "FIX_NOT_YET" ? 403 : 409, error.code);
    console.error("fix start failed", id, error);
    return errorJson("We couldn't start the fix. Please try again.", 500, "FIX_ERROR");
  }
}
