"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CloudDashboard, type CloudActions } from "@/components/cloud/CloudDashboard";
import { CloudLinkForm, dashboardPath, savedToken, saveToken } from "@/components/cloud/CloudForms";
import { Button } from "@/components/ui/Button";
import { CLOUD_COPY } from "@/content/cloud";
import type { CloudApp, CloudIssue } from "@/lib/cloud";
import { attribution } from "@/lib/funnel";
import { HTML_LANG, type Locale } from "@/lib/i18n";

type Data = { app: CloudApp; issues: CloudIssue[] };
class LinkError extends Error {}

/**
 * O painel de um cliente. A chave vem no fragmento do link (#t=), que não vai para servidor nem analytics, e segue
 * num cabeçalho. Sem ela, vale a guardada neste navegador. Um link de confirmação de e-mail confirma e abre. Na volta
 * do Stripe (?session_id=), a sessão paga liga o Pro.
 */
export function CloudAppView({ id }: { id: string }) {
  const [data, setData] = useState<(Data & { at: number }) | null>(null);
  const [problem, setProblem] = useState<"bad" | "failed" | "moved" | "limit" | "removed" | null>(null);
  const [confirming, setConfirming] = useState(false);
  // antes de carregar não se sabe o idioma do app: segue o do navegador
  const [locale, setLocale] = useState<Locale>("en");
  // o link deste painel foi cancelado aqui: o novo só existe no e-mail
  const [cancelled, setCancelled] = useState<{ sent: boolean; email: string } | null>(null);
  const token = useRef<string | null>(null);

  const call = useCallback(
    async <T,>(body?: unknown): Promise<T> => {
      const response = await fetch(`/api/cloud/${id}`, {
        method: body ? "POST" : "GET",
        headers: { "x-cloud-token": token.current ?? "", ...(body ? { "content-type": "application/json" } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (response.status === 404) throw new LinkError();
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as T;
    },
    [id],
  );

  const load = useCallback(async () => {
    const fresh = await call<Data>();
    setLocale(fresh.app.locale);
    setData({ ...fresh, at: Date.now() });
    setProblem(null);
  }, [call]);

  const post = useCallback(
    async (path: "claim" | "confirm", body: unknown): Promise<Response> => {
      const response = await fetch(`/api/cloud/${id}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!response.ok && response.status !== 404) throw new Error(String(response.status));
      return response;
    },
    [id],
  );

  const open = useCallback(async () => {
    setProblem(null);
    if (navigator.language.toLowerCase().startsWith("pt")) setLocale("pt");
    try {
      const fromLink = new URLSearchParams(window.location.hash.slice(1)).get("t");
      token.current = fromLink ?? token.current ?? savedToken(id);
      const session = new URLSearchParams(window.location.search).get("session_id");
      if (session) {
        setConfirming(true);
        const response = await post("claim", { session });
        if (response.ok) token.current = ((await response.json()) as { token: string }).token;
      }
      if (!token.current) throw new LinkError();
      try {
        await load();
      } catch (error) {
        if (!(error instanceof LinkError) || !fromLink) throw error;
        // ainda não abre o painel: pode ser o link que confirma o e-mail
        const response = await post("confirm", { token: fromLink });
        if (!response.ok) throw error;
        if (((await response.json()) as { status: string }).status === "limit") return setProblem("limit");
        await load();
      }
      saveToken(id, token.current);
      window.history.replaceState(null, "", dashboardPath(id, token.current));
    } catch (error) {
      setProblem(error instanceof LinkError ? "bad" : "failed");
    }
  }, [id, load, post]);

  useEffect(() => {
    const first = setTimeout(() => void open(), 0);
    // o link do e-mail, aberto nesta mesma aba, só troca o fragmento
    const onHash = () => void open();
    window.addEventListener("hashchange", onHash);
    return () => {
      clearTimeout(first);
      window.removeEventListener("hashchange", onHash);
    };
  }, [open]);

  // esperando a instalação, confere a cada 2 segundos para o evento de teste aparecer na hora; depois, a cada 30
  const loaded = data !== null;
  const waiting = data?.app.status === "active" && !data.app.connectedAt;
  useEffect(() => {
    if (!loaded) return;
    const started = Date.now();
    let last = started;
    let running = false;
    const timer = setInterval(() => {
      const every = waiting && Date.now() - started < 10 * 60_000 ? 2000 : 30_000;
      if (running || document.visibilityState !== "visible" || Date.now() - last < every - 100) return;
      running = true;
      last = Date.now();
      void load()
        .catch((error) => {
          if (!(error instanceof LinkError)) return;
          // o e-mail foi confirmado em outra aba deste navegador: a chave nova já está guardada
          const fresh = savedToken(id);
          if (fresh && fresh !== token.current) {
            token.current = fresh;
            window.history.replaceState(null, "", dashboardPath(id, fresh));
            return;
          }
          setData(null);
          setProblem("moved");
        })
        .finally(() => {
          running = false;
        });
    }, 2000);
    return () => clearInterval(timer);
  }, [loaded, waiting, load, id]);

  const t = CLOUD_COPY[locale].dash;
  const actions: CloudActions = {
    resolve: async (issue, resolved) => {
      await call({ action: resolved ? "resolve" : "reopen", issue });
      await load();
    },
    alerts: async (on) => {
      await call({ action: "alerts", on });
      await load();
    },
    billing: async () => {
      const { url } = await call<{ url: string }>({ action: "portal" });
      window.location.assign(url);
    },
    refresh: load,
    newLink: async () => {
      const { sent } = await call<{ sent: boolean }>({ action: "new_link" });
      token.current = null;
      saveToken(id, null);
      window.history.replaceState(null, "", window.location.pathname);
      setCancelled({ sent, email: data?.app.email ?? "" });
      setData(null);
    },
    saveEmail: async (email) => {
      const { status } = await call<{ status: "sent" | "wait" | "confirmed" | "failed" }>({ action: "email", email });
      if (status === "sent" || status === "confirmed") await load();
      return status;
    },
    upgrade: async () => {
      const { url } = await call<{ url: string }>({ action: "upgrade", utm: attribution().utm });
      window.location.assign(url);
    },
    webhook: async (url) => {
      const { status } = await call<{ status: "ok" | "plan" | "invalid" | "failed" }>({ action: "webhook", url });
      if (status === "ok") await load();
      return status;
    },
    addProject: async (url) => {
      const added = await call<{ id?: string; token?: string }>({ action: "add_project", url });
      if (!added.id || !added.token) return false;
      saveToken(added.id, added.token);
      window.location.assign(dashboardPath(added.id, added.token));
      return true;
    },
    remove: async () => {
      const { status } = await call<{ status: "ok" | "subscription" }>({ action: "delete" });
      if (status !== "ok") return false;
      saveToken(id, null);
      const next = data?.app.projects.find((project) => project.id !== id);
      if (next) window.location.assign(dashboardPath(next.id, next.token));
      else {
        setData(null);
        setProblem("removed");
      }
      return true;
    },
  };

  return (
    <div lang={HTML_LANG[locale]} className="container-page py-12 sm:py-16">
      {cancelled ? (
        <>
          <p role="status" className="mb-8 max-w-2xl break-words text-lg font-semibold">
            {cancelled.sent ? t.newLink.done(cancelled.email) : t.newLink.unsent}
          </p>
          {!cancelled.sent && <CloudLinkForm locale={locale} />}
        </>
      ) : data ? (
        <CloudDashboard app={data.app} issues={data.issues} now={data.at} actions={actions} />
      ) : problem === "removed" ? (
        <p role="status" className="text-lg font-semibold">
          {t.projects.removed}
        </p>
      ) : problem && problem !== "failed" ? (
        <>
          <p role="alert" className="mb-8 max-w-2xl text-lg font-semibold">
            {problem === "moved" ? t.moved : problem === "limit" ? t.limit : t.bad}
          </p>
          <CloudLinkForm locale={locale} />
        </>
      ) : problem === "failed" ? (
        <>
          <p role="alert" className="text-lg font-semibold">
            {t.failed}
          </p>
          <Button className="mt-4" onClick={() => void open()}>
            {t.retry}
          </Button>
        </>
      ) : (
        <p role="status" className="text-lg text-muted">
          {confirming ? t.confirming : t.loading}
        </p>
      )}
    </div>
  );
}
