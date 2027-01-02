import { confirmCloudEmail } from "@/lib/server/cloud";
import { errorJson, json } from "@/lib/server/request";
import { crossSite, readJson } from "@/lib/server/waitlist";

export const runtime = "nodejs";

/** POST { token }, do link de confirmação → { status: "ok" } e o link passa a abrir o painel; "limit" se o e-mail já tem um projeto grátis. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const { id } = await params;
  const body = await readJson(request, 1024);
  try {
    const status = await confirmCloudEmail(id, body?.token);
    return status ? json({ status }) : errorJson("This link isn't valid.", 404, "NOT_FOUND");
  } catch (error) {
    console.error("cloud confirm failed", error);
    return errorJson("We couldn't confirm your email. Please try again.", 500, "CLOUD_ERROR");
  }
}
