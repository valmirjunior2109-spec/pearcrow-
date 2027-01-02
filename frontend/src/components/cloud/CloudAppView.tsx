"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CloudDashboard, type CloudActions } from "@/components/cloud/CloudDashboard";
import { CloudLinkForm } from "@/components/cloud/CloudForms";
import { Button } from "@/components/ui/Button";
import { CLOUD_COPY } from "@/content/cloud";
import type { CloudApp, CloudIssue } from "@/lib/cloud";
import { HTML_LANG, type Locale } from "@/lib/i18n";

type Data = { app: CloudApp; issues: CloudIssue[] };
class LinkError extends Error {}

/**
 * O painel de um cliente. A chave vem no fragmento do link (#t=), que não vai para servidor nem analytics, e segue
 * num cabeçalho. Na volta do Stripe (?session_id=), troca a sessão paga pela chave.
 */
export function CloudAppView({ id }: { id: string }) {
  const [data, setData] = useState<(Data & { at: number }) | null>(null);
  const [problem, setProblem] = useState<"bad" | "failed" | null>(null);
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

  const open = useCallback(async () => {
    setProblem(null);
    if (navigator.language.toLowerCase().startsWith("pt")) setLocale("pt");
    try {
      token.current = new URLSearchParams(window.location.hash.slice(1)).get("t") ?? token.current;
      const session = new URLSearchParams(window.location.search).get("session_id");
      if (!token.current && session) {
        setConfirming(true);
        const response = await fetch(`/api/cloud/${id}/claim`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ session }) });
        if (response.status === 404) throw new LinkError();
        if (!response.ok) throw new Error(String(response.status));
        token.current = ((await response.json()) as { token: string }).token;
        window.history.replaceState(null, "", `/cloud/app/${id}#t=${token.current}`);
      }
      if (!token.current) throw new LinkError();
      await load();
    } catch (error) {
      setProblem(error instanceof LinkError ? "bad" : "failed");
    }
  }, [id, load]);

  useEffect(() => {
    const first = setTimeout(() => void open(), 0);
    return () => clearTimeout(first);
  }, [open]);

  // esperando a instalação: confere sozinho, para o "Conectado" aparecer assim que a pessoa abrir o app
  const waiting = data?.app.status === "active" && !data.app.connectedAt;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load().catch(() => undefined);
    }, 8000);
    return () => clearInterval(timer);
  }, [waiting, load]);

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
      window.history.replaceState(null, "", window.location.pathname);
      setCancelled({ sent, email: data?.app.email ?? "" });
      setData(null);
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
      ) : problem === "bad" ? (
        <>
          <p role="alert" className="mb-8 max-w-2xl text-lg font-semibold">
            {t.bad}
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
