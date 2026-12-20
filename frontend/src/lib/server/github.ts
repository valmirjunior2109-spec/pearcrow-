import { createSign } from "node:crypto";
import { ConfigError } from "./db";
import { sign, verifySignature } from "./request";
import { getSetting } from "./settings";

/**
 * O GitHub App da Pearcrow (Pearcrow Fix). Sem dependência nova: o JWT do app é assinado com node:crypto (RS256)
 * e o resto são chamadas REST. As credenciais vêm de app_settings.github_app, gravado quando o dono cria o app em
 * /admin com um clique (fluxo de manifesto do GitHub), ou destas variáveis, que têm prioridade:
 *   GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY (o .pem; "\n" literais viram quebras de linha), GITHUB_APP_SLUG,
 *   GITHUB_APP_CLIENT_ID e GITHUB_APP_CLIENT_SECRET (o OAuth da instalação: prova que quem voltou do GitHub
 *   tem acesso à instalação, para ninguém apontar a Pearcrow para o repositório de outra pessoa).
 * Permissões do app: Contents (read & write), Pull requests (read & write), Checks (read), Commit statuses (read),
 * Metadata (read).
 */

const API = "https://api.github.com";

export interface GitHubAppConfig {
  id: string;
  slug: string;
  pem: string;
  clientId: string;
  clientSecret: string;
}

/**
 * As credenciais do app: das variáveis de ambiente, ou de app_settings.github_app (gravado pelo fluxo de manifesto
 * em /admin, que cria o app no GitHub com um clique). null quando ainda não existe.
 */
export async function githubApp(): Promise<GitHubAppConfig | null> {
  const e = (n: string) => process.env[n]?.trim() || "";
  if (e("GITHUB_APP_ID") && e("GITHUB_APP_PRIVATE_KEY") && e("GITHUB_APP_SLUG") && e("GITHUB_APP_CLIENT_ID") && e("GITHUB_APP_CLIENT_SECRET")) {
    return { id: e("GITHUB_APP_ID"), slug: e("GITHUB_APP_SLUG"), pem: e("GITHUB_APP_PRIVATE_KEY").replace(/\\n/g, "\n"), clientId: e("GITHUB_APP_CLIENT_ID"), clientSecret: e("GITHUB_APP_CLIENT_SECRET") };
  }
  const saved = await getSetting<{ id: number | string; slug: string; pem: string; client_id: string; client_secret: string }>("github_app");
  if (!saved) return null;
  return { id: String(saved.id), slug: saved.slug, pem: saved.pem, clientId: saved.client_id, clientSecret: saved.client_secret };
}

async function app(): Promise<GitHubAppConfig> {
  const config = await githubApp();
  if (!config) throw new ConfigError("The Pearcrow GitHub App isn't set up yet (create it in /admin).");
  return config;
}

export async function githubConfigured(): Promise<boolean> {
  return Boolean(await githubApp().catch(() => null));
}

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64url");

/** O JWT do app (vale 9 minutos; o GitHub aceita até 10). */
export async function appJwt(now = Math.floor(Date.now() / 1000)): Promise<string> {
  const config = await app();
  const key = config.pem;
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({ iat: now - 60, exp: now + 540, iss: config.id }));
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  return `${header}.${payload}.${b64url(signer.sign(key))}`;
}

export class GitHubError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function gh<T>(path: string, token: string, init: { method?: string; body?: unknown; auth?: "Bearer" | "token" } = {}): Promise<T> {
  const response = await fetch(path.startsWith("http") ? path : `${API}${path}`, {
    method: init.method ?? "GET",
    headers: {
      accept: "application/vnd.github+json",
      authorization: `${init.auth ?? "Bearer"} ${token}`,
      "x-github-api-version": "2022-11-28",
      "user-agent": "pearcrow-fix",
      ...(init.body ? { "content-type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    let message = text.slice(0, 300);
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? message;
    } catch {}
    throw new GitHubError(response.status, `GitHub ${init.method ?? "GET"} ${path.split("?")[0]} → ${response.status}: ${message}`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Um token de instalação (vale 1 hora), opcionalmente restrito a um repositório. */
export async function installationToken(installationId: number, repo?: string): Promise<string> {
  const body = repo ? { repositories: [repo.split("/")[1]], permissions: { contents: "write", pull_requests: "write", checks: "read", statuses: "read", metadata: "read" } } : undefined;
  const data = await gh<{ token: string }>(`/app/installations/${installationId}/access_tokens`, await appJwt(), { method: "POST", body });
  return data.token;
}

export interface RepoInfo {
  full_name: string;
  private: boolean;
  default_branch: string;
  installation_id: number;
}

/** Os repositórios que cada instalação deixou a Pearcrow acessar (até 100 por instalação). */
export async function listRepos(installationIds: number[]): Promise<RepoInfo[]> {
  const all: RepoInfo[] = [];
  for (const id of installationIds) {
    const token = await installationToken(id);
    const data = await gh<{ repositories: { full_name: string; private: boolean; default_branch: string }[] }>(`/installation/repositories?per_page=100`, token);
    for (const r of data.repositories) all.push({ full_name: r.full_name, private: r.private, default_branch: r.default_branch, installation_id: id });
  }
  return all.sort((a, b) => a.full_name.localeCompare(b.full_name));
}

// ---------------------------------------------------------------- instalação + OAuth

/** O state do GitHub: o id do pedido de correção com uma assinatura HMAC (o GitHub devolve como veio). */
export function signState(jobId: string): string {
  return `${jobId}.${sign("fix-github", jobId)}`;
}

export function verifyState(state: string | null): string | null {
  if (!state) return null;
  const [jobId, mac] = state.split(".");
  return jobId && verifySignature("fix-github", jobId, mac) ? jobId : null;
}

/** Instalar o app (escolher os repositórios). Com "Request user authorization during installation" ligado, o GitHub volta para o callback com ?code. */
export async function installUrl(jobId: string): Promise<string> {
  return `https://github.com/apps/${(await app()).slug}/installations/new?state=${encodeURIComponent(signState(jobId))}`;
}

/** Para quem já instalou o app: só autoriza, e a Pearcrow lê as instalações a que a pessoa tem acesso. */
export async function authorizeUrl(jobId: string, redirectUri: string): Promise<string> {
  const params = new URLSearchParams({ client_id: (await app()).clientId, state: signState(jobId), redirect_uri: redirectUri });
  return `https://github.com/login/oauth/authorize?${params}`;
}

/** Troca o ?code pelo token do usuário e devolve o login e as instalações deste app a que ele tem acesso. */
export async function userInstallations(code: string): Promise<{ login: string; installationIds: number[] }> {
  const config = await app();
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ client_id: config.clientId, client_secret: config.clientSecret, code }),
    cache: "no-store",
  });
  const data = (await response.json().catch(() => ({}))) as { access_token?: string; error?: string };
  if (!data.access_token) throw new GitHubError(401, `GitHub OAuth failed: ${data.error ?? response.status}`);
  const user = await gh<{ login: string }>("/user", data.access_token);
  const list = await gh<{ installations: { id: number; app_slug: string }[] }>("/user/installations?per_page=100", data.access_token);
  const slug = config.slug;
  return { login: user.login, installationIds: list.installations.filter((i) => i.app_slug === slug).map((i) => i.id) };
}

// ---------------------------------------------------------------- PR e merge

export async function branchExists(token: string, repo: string, branch: string): Promise<boolean> {
  try {
    await gh(`/repos/${repo}/branches/${encodeURIComponent(branch)}`, token);
    return true;
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return false;
    throw error;
  }
}

export async function openPullRequest(token: string, repo: string, input: { head: string; base: string; title: string; body: string }): Promise<{ number: number; html_url: string }> {
  try {
    return await gh<{ number: number; html_url: string }>(`/repos/${repo}/pulls`, token, { method: "POST", body: input });
  } catch (error) {
    // já existe um PR deste branch (outra chamada abriu antes): reaproveita
    if (error instanceof GitHubError && error.status === 422) {
      const [owner] = repo.split("/");
      const open = await gh<{ number: number; html_url: string }[]>(`/repos/${repo}/pulls?state=open&head=${encodeURIComponent(`${owner}:${input.head}`)}`, token);
      if (open[0]) return open[0];
    }
    throw error;
  }
}

export type ChecksVerdict = "pending" | "passed" | "failed" | "none";

/** O resultado dos checks do commit (check runs + commit statuses). Sem nenhum check configurado: passed. */
export async function checksVerdict(token: string, repo: string, sha: string): Promise<ChecksVerdict> {
  const [runs, status] = await Promise.all([
    gh<{ check_runs: { status: string; conclusion: string | null }[] }>(`/repos/${repo}/commits/${sha}/check-runs?per_page=100`, token),
    gh<{ state: string; statuses: unknown[] }>(`/repos/${repo}/commits/${sha}/status`, token),
  ]);
  // nenhum check nem status: o repositório não tem CI (ou ainda não registrou), e "passou" não vale como aprovação
  if (!runs.check_runs.length && !status.statuses.length) return "none";
  const bad = ["failure", "cancelled", "timed_out", "action_required", "startup_failure"];
  if (runs.check_runs.some((r) => r.status === "completed" && r.conclusion && bad.includes(r.conclusion))) return "failed";
  if (status.statuses.length && (status.state === "failure" || status.state === "error")) return "failed";
  if (runs.check_runs.some((r) => r.status !== "completed")) return "pending";
  if (status.statuses.length && status.state === "pending") return "pending";
  return "passed";
}

export interface PullState {
  merged: boolean;
  state: string;
  mergeable: boolean | null;
  head: { sha: string };
  html_url: string;
}

export const getPull = (token: string, repo: string, n: number) => gh<PullState>(`/repos/${repo}/pulls/${n}`, token);

export async function mergePull(token: string, repo: string, n: number, sha: string, title: string): Promise<void> {
  await gh(`/repos/${repo}/pulls/${n}/merge`, token, { method: "PUT", body: { merge_method: "squash", sha, commit_title: title } });
}
