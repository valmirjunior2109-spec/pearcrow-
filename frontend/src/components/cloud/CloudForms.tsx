"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CLOUD_COPY } from "@/content/cloud";
import { sendFunnelEvent } from "@/lib/funnel";
import { apiError, type Locale } from "@/lib/i18n";
import { WAITLIST_EMAIL_RE } from "@/lib/waitlist";

async function post<T>(url: string, body: unknown, locale: Locale, fallback: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error(fallback);
  }
  const data = (await response.json().catch(() => ({}))) as T & { error?: { message?: string; code?: string } };
  if (!response.ok) throw new Error(apiError(locale, data.error, fallback));
  return data;
}

/** A chave do painel fica neste navegador, para abrir de novo sem o link (o link continua valendo em qualquer lugar). */
const tokenKey = (id: string) => `pearcrow-cloud-${id}`;
export function savedToken(id: string): string | null {
  try {
    return window.localStorage.getItem(tokenKey(id));
  } catch {
    return null;
  }
}
export function saveToken(id: string, token: string | null): void {
  try {
    if (token) window.localStorage.setItem(tokenKey(id), token);
    else window.localStorage.removeItem(tokenKey(id));
  } catch {
    // sem armazenamento: vale só o link
  }
}
export const dashboardPath = (id: string, token: string) => `/cloud/app/${id}#t=${token}`;

async function startProject(url: string, locale: Locale, place: string, website = ""): Promise<void> {
  const t = CLOUD_COPY[locale].form;
  const { id, token } = await post<{ id: string; token: string }>("/api/cloud/projects", { url, locale, website }, locale, t.error);
  sendFunnelEvent("cta_click", `cloud_start_${place}`);
  saveToken(id, token);
  window.location.assign(dashboardPath(id, token));
}

/** Só o endereço do app: cria o projeto grátis e abre o painel. */
export function CloudStartForm({ locale, place }: { locale: Locale; place: "cloud" | "home" | "shared" }) {
  const t = CLOUD_COPY[locale];
  const id = useId();
  const [url, setUrl] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!url.trim()) return setError(apiError(locale, { code: "INVALID_URL", message: "Enter your app's public address, like myapp.vercel.app." }, t.form.error));
    setBusy(true);
    setError(null);
    try {
      await startProject(url.trim(), locale, place, website);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.form.error);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="relative">
      <label htmlFor={id} className="block font-semibold">
        {t.form.url}
      </label>
      <div className={place !== "cloud" ? "mt-1.5 flex flex-col gap-3 sm:flex-row" : "mt-1.5 grid gap-4"}>
        <Input id={id} inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} maxLength={300} placeholder="myapp.vercel.app" value={url} onChange={(e) => setUrl(e.target.value)} disabled={busy} aria-invalid={error ? true : undefined} aria-describedby={`${id}-error ${id}-note`} className="min-w-0 flex-1" />
        <Button type="submit" size="lg" disabled={busy} className="whitespace-normal">
          {busy ? t.form.busy : t.form.submit}
        </Button>
      </div>
      {/* só robô preenche */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <p id={`${id}-error`} role="alert" className={error ? "mt-3 font-semibold text-critical" : "sr-only"}>
        {error ?? ""}
      </p>
      <p id={`${id}-note`} className="mt-3 text-[15px] text-muted">
        {t.form.note}
      </p>
    </form>
  );
}

/** O mesmo começo com o endereço já conhecido: no fim do teste por URL. */
export function CloudStartButton({ locale, url, label }: { locale: Locale; url: string; label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = CLOUD_COPY[locale].form;
  return (
    <>
      <Button
        variant="secondary"
        disabled={busy}
        className="mt-3 whitespace-normal"
        onClick={() => {
          setBusy(true);
          setError(null);
          void startProject(url, locale, "check").catch((err: unknown) => {
            setError(err instanceof Error ? err.message : t.error);
            setBusy(false);
          });
        }}
      >
        {busy ? t.busy : label}
      </Button>
      <p role="alert" className={error ? "mt-2 font-semibold text-critical" : "sr-only"}>
        {error ?? ""}
      </p>
    </>
  );
}

/** "Já tem um painel?": manda o link para o e-mail em que ele foi salvo. */
export function CloudLinkForm({ locale }: { locale: Locale }) {
  const t = CLOUD_COPY[locale];
  const id = useId();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!WAITLIST_EMAIL_RE.test(email.trim())) return setError(t.invalidEmail);
    setState("busy");
    setError(null);
    try {
      await post("/api/cloud/link", { email: email.trim(), locale }, locale, t.lost.error);
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.lost.error);
      setState("idle");
    }
  }

  return (
    <div className="max-w-md">
      <h2 className="text-xl font-bold">{t.lost.title}</h2>
      <p className="mt-2 text-muted">{t.lost.text}</p>
      {state === "sent" ? (
        <p role="status" className="mt-4 font-semibold">
          {t.lost.sent}
        </p>
      ) : (
        <form onSubmit={(e) => void submit(e)} noValidate className="mt-4">
          <label htmlFor={id} className="block font-semibold">
            {t.dash.save.label}
          </label>
          <Input id={id} type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} disabled={state === "busy"} className="mt-1.5" />
          <p role="alert" className={error ? "mt-2 font-semibold text-critical" : "sr-only"}>
            {error ?? ""}
          </p>
          <Button type="submit" variant="secondary" disabled={state === "busy"} className="mt-3">
            {t.lost.submit}
          </Button>
        </form>
      )}
    </div>
  );
}
