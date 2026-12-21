"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, GitMerge, GitPullRequest, Github, Loader2, Lock, Wrench } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { apiError, type Locale } from "@/lib/i18n";

type Status = "awaiting_payment" | "awaiting_github" | "choose_repo" | "running" | "pr_open" | "merged" | "checks_failed" | "no_changes" | "failed";

interface View {
  id: string;
  status: Status;
  appUrl: string | null;
  problems: number;
  githubLogin: string | null;
  repo: string | null;
  prUrl: string | null;
  summary: string | null;
  error: string | null;
}

const COPY = {
  en: {
    title: (app: string | null) => (app ? `Fix ${app} on GitHub` : "Fix on GitHub"),
    lead: (n: number) => `Pearcrow fixes the ${n === 1 ? "problem" : `${n} problems`} from your report in your code, opens a pull request and merges it when your checks pass.`,
    steps: ["Subscription", "Connect GitHub", "Pick the repository", "Pearcrow fixes the code", "Pull request and merge"],
    confirming: "Confirming your payment…",
    unpaid: "This fix needs an active Pearcrow subscription. If you just paid, this page updates in a few seconds.",
    connect: "Connect GitHub",
    connectHint: "You choose which repositories Pearcrow can access. Pearcrow only gets read and write access to code and pull requests in those, nothing else.",
    already: "Already installed the Pearcrow app? Authorize instead",
    connected: (login: string | null) => (login ? `Connected as @${login}.` : "GitHub connected."),
    pick: "Repository with this app's code",
    loadingRepos: "Loading your repositories…",
    noRepos: "No repositories yet. Add the repository to the Pearcrow app on GitHub, then reload.",
    addRepos: "Add repositories on GitHub",
    start: "Fix it",
    starting: "Starting…",
    running: (repo: string | null) => `Pearcrow is fixing ${repo ?? "your repository"}. It reads the code, fixes each problem, runs your build and pushes a branch. This usually takes 5 to 20 minutes. You can close this page: we email you when it's done.`,
    prOpen: "Pull request open. Pearcrow merges it as soon as your repository's checks pass. If your repository has no checks, it stays open for you to review, and so do security fixes.",
    merged: "Merged. The fix is in your main branch.",
    noChanges: "The fixer found nothing in the code to change. The details are below.",
    viewPr: "View the pull request",
    summary: "What Pearcrow changed",
    recheck: "Run the free check again after your deploy to confirm.",
    githubError: "GitHub didn't finish the connection. Try again.",
    noInstallation: "We didn't find the Pearcrow app on your account. Install it and pick the repository.",
    error: "Something went wrong. Please reload.",
  },
  pt: {
    title: (app: string | null) => (app ? `Corrigir ${app} no GitHub` : "Corrigir no GitHub"),
    lead: (n: number) => `A Pearcrow corrige ${n === 1 ? "o problema" : `os ${n} problemas`} do seu relatório no seu código, abre um pull request e faz o merge quando os seus checks passarem.`,
    steps: ["Assinatura", "Conectar o GitHub", "Escolher o repositório", "A Pearcrow corrige o código", "Pull request e merge"],
    confirming: "Confirmando o pagamento…",
    unpaid: "Esta correção precisa de uma assinatura ativa da Pearcrow. Se você acabou de pagar, a página atualiza em alguns segundos.",
    connect: "Conectar o GitHub",
    connectHint: "Você escolhe quais repositórios a Pearcrow pode acessar. Ela só ganha leitura e escrita de código e pull requests neles, nada mais.",
    already: "Já instalou o app da Pearcrow? Só autorize",
    connected: (login: string | null) => (login ? `Conectado como @${login}.` : "GitHub conectado."),
    pick: "Repositório com o código deste app",
    loadingRepos: "Carregando seus repositórios…",
    noRepos: "Nenhum repositório ainda. Adicione o repositório ao app da Pearcrow no GitHub e recarregue.",
    addRepos: "Adicionar repositórios no GitHub",
    start: "Corrigir",
    starting: "Começando…",
    running: (repo: string | null) => `A Pearcrow está corrigindo ${repo ?? "o seu repositório"}. Ela lê o código, corrige cada problema, roda o seu build e faz push de um branch. Leva de 5 a 20 minutos. Pode fechar a página: avisamos por e-mail quando terminar.`,
    prOpen: "Pull request aberto. A Pearcrow faz o merge assim que os checks do seu repositório passarem. Se o repositório não tiver checks, ele fica aberto para você revisar, e as correções de segurança também.",
    merged: "Merge feito. A correção está no seu branch principal.",
    noChanges: "O agente não achou nada no código para mudar. Os detalhes estão abaixo.",
    viewPr: "Ver o pull request",
    summary: "O que a Pearcrow mudou",
    recheck: "Rode o teste grátis de novo depois do deploy para confirmar.",
    githubError: "O GitHub não terminou a conexão. Tente de novo.",
    noInstallation: "Não achamos o app da Pearcrow na sua conta. Instale e escolha o repositório.",
    error: "Algo deu errado. Recarregue a página.",
  },
} satisfies Record<Locale, unknown>;

const STEP_OF: Record<Status, number> = { awaiting_payment: 0, awaiting_github: 1, choose_repo: 2, running: 3, pr_open: 4, merged: 5, checks_failed: 4, no_changes: 4, failed: 3 };
const POLLING: Status[] = ["awaiting_payment", "running", "pr_open"];

/**
 * A página do pedido de correção (/fix/<id>?k=): mostra o passo atual e chama a API, que anda o pedido a cada
 * leitura (pagamento → GitHub → repositório → agente → PR → merge).
 */
export function FixFlow({ id, k, sessionId, locale, githubNotice }: { id: string; k: string; sessionId?: string; locale: Locale; githubNotice?: string }) {
  const t = COPY[locale];
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [repos, setRepos] = useState<{ name: string; private: boolean }[] | null>(null);
  const [repo, setRepo] = useState("");
  const [busy, setBusy] = useState(false);
  const query = `k=${encodeURIComponent(k)}${sessionId ? `&session_id=${encodeURIComponent(sessionId)}` : ""}`;

  const load = useCallback(async () => {
    const response = await fetch(`/api/fix/${id}?${query}`, { cache: "no-store" });
    const data = (await response.json().catch(() => ({}))) as View & { error?: { message?: string; code?: string } };
    if (!response.ok) {
      setError(apiError(locale, data.error as { message?: string; code?: string } | undefined, t.error));
      return null;
    }
    setView(data);
    return data;
  }, [id, query, locale, t.error]);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const data = await load().catch(() => null);
      if (!stop && data && POLLING.includes(data.status)) timer = setTimeout(tick, data.status === "awaiting_payment" ? 3000 : 8000);
    };
    void tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [load]);

  useEffect(() => {
    if (view?.status !== "choose_repo" || repos) return;
    fetch(`/api/fix/${id}/repos?k=${encodeURIComponent(k)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { repos?: { name: string; private: boolean }[] }) => {
        setRepos(data.repos ?? []);
        if (data.repos?.length === 1) setRepo(data.repos[0].name);
      })
      .catch(() => setRepos([]));
  }, [view?.status, repos, id, k]);

  async function start() {
    if (!repo || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/fix/${id}/start`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ k, repo }) });
      const data = (await response.json().catch(() => ({}))) as View & { error?: { message?: string; code?: string } };
      if (!response.ok) throw new Error(apiError(locale, data.error as { message?: string; code?: string } | undefined, t.error));
      setView(data);
      setTimeout(() => void load(), 8000);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  if (!view) {
    return error ? <p role="alert" className="font-semibold text-critical">{error}</p> : <p className="flex items-center gap-2 text-muted"><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />{t.confirming}</p>;
  }

  const step = STEP_OF[view.status];
  const githubHref = `/api/fix/${id}/github?k=${encodeURIComponent(k)}`;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">{t.title(view.appUrl)}</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">{t.lead(view.problems)}</p>
      </div>

      <ol className="grid gap-2 sm:grid-cols-5" aria-label={t.title(view.appUrl)}>
        {t.steps.map((label, i) => {
          const done = i < step || view.status === "merged";
          const current = i === step && view.status !== "merged";
          return (
            <li key={label} aria-current={current ? "step" : undefined} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-sm", done ? "border-success/40 bg-card" : current ? "border-ink bg-card font-semibold" : "border-line text-muted")}>
              <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs", done ? "bg-success text-bg" : current ? "bg-ink text-bg" : "bg-surface")}>
                {done ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : i + 1}
              </span>
              {label}
            </li>
          );
        })}
      </ol>

      <section className="rounded-xl border border-line-strong bg-card p-5 shadow-card sm:p-8" aria-live="polite">
        {view.status === "awaiting_payment" && (
          <p className="flex items-start gap-3">
            <Lock aria-hidden="true" className="mt-1 h-4 w-4 shrink-0" />
            {t.unpaid}
          </p>
        )}

        {view.status === "awaiting_github" && (
          <div className="space-y-4">
            {githubNotice && <p role="alert" className="font-semibold text-critical">{githubNotice === "no_installation" ? t.noInstallation : t.githubError}</p>}
            <a href={githubHref} className={buttonClasses("primary", "lg")}>
              <Github aria-hidden="true" className="h-5 w-5" />
              {t.connect}
            </a>
            <p className="max-w-xl text-sm text-muted">{t.connectHint}</p>
            <a href={`${githubHref}&mode=authorize`} className="text-sm font-semibold text-accent">
              {t.already}
            </a>
          </div>
        )}

        {view.status === "choose_repo" && (
          <div className="space-y-4">
            <p className="flex items-center gap-2 text-sm text-muted">
              <Github aria-hidden="true" className="h-4 w-4" />
              {t.connected(view.githubLogin)}
            </p>
            {repos === null ? (
              <p className="flex items-center gap-2 text-muted"><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />{t.loadingRepos}</p>
            ) : repos.length === 0 ? (
              <div className="space-y-3">
                <p>{t.noRepos}</p>
                <a href={githubHref} className={buttonClasses("secondary")}>{t.addRepos}</a>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold">
                  {t.pick}
                  <select value={repo} onChange={(e) => setRepo(e.target.value)} className="min-h-11 rounded-lg border border-line-strong bg-bg px-3 font-mono text-[15px] font-normal">
                    <option value="" disabled>—</option>
                    {repos.map((r) => (
                      <option key={r.name} value={r.name}>{r.name}{r.private ? " 🔒" : ""}</option>
                    ))}
                  </select>
                </label>
                <Button size="lg" onClick={start} disabled={!repo || busy}>
                  <Wrench aria-hidden="true" className="h-4 w-4" />
                  {busy ? t.starting : t.start}
                </Button>
              </div>
            )}
          </div>
        )}

        {view.status === "running" && (
          <p className="flex items-start gap-3">
            <Loader2 aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 animate-spin" />
            {t.running(view.repo)}
          </p>
        )}

        {(view.status === "pr_open" || view.status === "merged" || view.status === "checks_failed") && (
          <div className="space-y-4">
            <p className="flex items-start gap-3 font-semibold">
              {view.status === "merged" ? <GitMerge aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-success" /> : <GitPullRequest aria-hidden="true" className="mt-1 h-5 w-5 shrink-0" />}
              {view.status === "merged" ? t.merged : view.status === "pr_open" ? t.prOpen : view.error}
            </p>
            {view.prUrl && (
              <a href={view.prUrl} target="_blank" rel="noreferrer" className={buttonClasses("secondary")}>
                {t.viewPr}
              </a>
            )}
            {view.status === "merged" && <p className="text-sm text-muted">{t.recheck}</p>}
          </div>
        )}

        {view.status === "no_changes" && <p>{t.noChanges}</p>}
        {view.status === "failed" && <p role="alert" className="font-semibold text-critical">{view.error}</p>}
        {error && <p role="alert" className="mt-4 font-semibold text-critical">{error}</p>}
      </section>

      {view.summary && (
        <section>
          <h2 className="text-xl font-bold">{t.summary}</h2>
          <pre className="mt-3 max-h-[480px] overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-surface p-4 text-sm">{view.summary}</pre>
        </section>
      )}
    </div>
  );
}
