"use client";

import { useEffect, useState } from "react";
import { Github } from "lucide-react";
import { Button } from "@/components/ui/Button";

/** Pearcrow Fix: cria o GitHub App com um clique (fluxo de manifesto) e mostra se o agente está pronto. */
export function GitHubAppPanel({ token }: { token: string }) {
  const [status, setStatus] = useState<{ app: { slug: string; url: string } | null; agentReady: boolean } | null>(null);
  const [org, setOrg] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setNotice(new URLSearchParams(window.location.search).get("github_app")), 0);
    fetch("/api/admin/github-app", { headers: { authorization: `Bearer ${token}` }, cache: "no-store" })
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setError("Couldn't read the GitHub App status."));
    return () => clearTimeout(timer);
  }, [token]);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/github-app", { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ org: org.trim() || undefined }) });
      const data = (await response.json()) as { action?: string; manifest?: string; error?: { message?: string } };
      if (!response.ok || !data.action || !data.manifest) throw new Error(data.error?.message ?? "Couldn't start.");
      const form = document.createElement("form");
      form.method = "post";
      form.action = data.action;
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "manifest";
      input.value = data.manifest;
      form.appendChild(input);
      document.body.appendChild(form);
      form.submit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start.");
      setBusy(false);
    }
  }

  return (
    <section className="mt-10 rounded-xl border border-line-strong bg-card p-5">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Github aria-hidden="true" className="h-5 w-5" />
        Pearcrow Fix setup
      </h2>
      {notice && <p className="mt-2 text-sm font-semibold">GitHub App: {notice}</p>}
      {!status ? (
        <p className="mt-3 text-muted">Loading…</p>
      ) : (
        <ul className="mt-3 space-y-2 text-[15px]">
          <li>
            GitHub App:{" "}
            {status.app ? (
              <a href={status.app.url} target="_blank" rel="noreferrer">
                {status.app.slug} ✓
              </a>
            ) : (
              "not created"
            )}
          </li>
          <li>Fixer agent: {status.agentReady ? "ANTHROPIC_API_KEY set ✓ (agent is created on the first fix)" : "missing ANTHROPIC_API_KEY in Vercel"}</li>
        </ul>
      )}
      {status && !status.app && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            GitHub organization (empty = your personal account)
            <input value={org} onChange={(e) => setOrg(e.target.value)} className="min-h-11 rounded-lg border border-line-strong bg-bg px-3 font-normal" />
          </label>
          <Button onClick={create} disabled={busy}>
            {busy ? "Opening GitHub…" : "Create the GitHub App"}
          </Button>
        </div>
      )}
      {error && <p role="alert" className="mt-3 font-semibold text-critical">{error}</p>}
    </section>
  );
}
