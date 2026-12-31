import { adminFromRequest } from "@/lib/server/admin";
import { fixAgentConfigured } from "@/lib/server/fix-agent";
import { githubApp } from "@/lib/server/github";
import { errorJson, json, sign } from "@/lib/server/request";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

/**
 * O GitHub App do Pearcrow Fix, criado com um clique pelo fluxo de manifesto do GitHub: o /admin envia o manifesto
 * para github.com/settings/apps/new, o dono confirma, e o GitHub volta para /api/admin/github-app/callback com um code
 * que vira o id, a chave privada e o client secret, gravados em app_settings (sem copiar segredo à mão).
 *
 * GET  → { app: { slug, url } | null, agentReady }   (só o admin)
 * POST → { action, manifest, state }                  (o formulário que o navegador do admin envia ao GitHub)
 */
export async function GET(request: Request) {
  if (!(await adminFromRequest(request))) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const app = await githubApp().catch(() => null);
  return json({ app: app ? { slug: app.slug, url: `https://github.com/apps/${app.slug}` } : null, agentReady: fixAgentConfigured() }, 200, { "cache-control": "no-store" });
}

export async function POST(request: Request) {
  if (!(await adminFromRequest(request))) return errorJson("Not allowed.", 403, "FORBIDDEN");
  if (await githubApp().catch(() => null)) return errorJson("The GitHub App already exists.", 409, "EXISTS");
  const body = (await request.json().catch(() => ({}))) as { org?: unknown };
  const org = typeof body.org === "string" && /^[A-Za-z0-9-]{1,39}$/.test(body.org) ? body.org : null;
  const expires = String(Date.now() + 15 * 60 * 1000);
  const state = `${expires}.${sign("github-app-manifest", expires)}`;
  const manifest = {
    name: "Pearcrow Fix",
    url: SITE_URL,
    description: "Fixes the production problems Pearcrow finds in your app, opens a pull request and merges it when your checks pass.",
    hook_attributes: { url: `${SITE_URL}/api/github/webhook`, active: false },
    redirect_url: `${SITE_URL}/api/admin/github-app/callback`,
    callback_urls: [`${SITE_URL}/api/github/callback`],
    request_oauth_on_install: true,
    setup_on_update: false,
    public: true,
    default_permissions: { contents: "write", pull_requests: "write", checks: "read", statuses: "read", metadata: "read" },
    default_events: [],
  };
  const action = org ? `https://github.com/organizations/${org}/settings/apps/new?state=${state}` : `https://github.com/settings/apps/new?state=${state}`;
  return json({ action, manifest: JSON.stringify(manifest), state });
}
