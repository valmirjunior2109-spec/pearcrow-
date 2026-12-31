import { UUID_RE } from "@/lib/server/db";
import { fixJobForKey } from "@/lib/server/fix";
import { listRepos } from "@/lib/server/github";
import { errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";

/** GET /api/fix/<id>/repos?k= → os repositórios que a instalação do GitHub App liberou para este pedido. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return errorJson("Not found.", 404, "NOT_FOUND");
  const job = await fixJobForKey(id, new URL(request.url).searchParams.get("k"));
  if (!job || job.status !== "choose_repo") return errorJson("Not found.", 404, "NOT_FOUND");
  try {
    const repos = await listRepos(job.installation_ids);
    return json({ repos: repos.map((r) => ({ name: r.full_name, private: r.private, defaultBranch: r.default_branch })) }, 200, { "cache-control": "no-store" });
  } catch (error) {
    console.error("fix repos failed", id, error);
    return errorJson("We couldn't read your repositories from GitHub. Please reload.", 502, "GITHUB_ERROR");
  }
}
