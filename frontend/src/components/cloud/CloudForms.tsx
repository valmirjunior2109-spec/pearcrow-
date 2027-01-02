"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CLOUD_COPY } from "@/content/cloud";
import { attribution, sendFunnelEvent } from "@/lib/funnel";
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

/** Endereço do app + e-mail → Stripe Checkout do Pearcrow Cloud. */
export function CloudCheckoutForm({ locale }: { locale: Locale }) {
  const t = CLOUD_COPY[locale];
  const id = useId();
  const [url, setUrl] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!url.trim()) return setError(apiError(locale, { code: "INVALID_URL", message: "Enter your app's public address, like myapp.vercel.app." }, t.form.error));
    if (!WAITLIST_EMAIL_RE.test(email.trim())) return setError(t.invalidEmail);
    setBusy(true);
    setError(null);
    try {
      const data = await post<{ url: string }>("/api/cloud/checkout", { url: url.trim(), email: email.trim(), locale, website, utm: attribution().utm }, locale, t.form.error);
      sendFunnelEvent("cta_click", "cloud_checkout");
      window.location.assign(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.form.error);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="relative">
      <label htmlFor={`${id}-url`} className="block font-semibold">
        {t.form.url}
      </label>
      <Input id={`${id}-url`} inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} maxLength={300} value={url} onChange={(e) => setUrl(e.target.value)} disabled={busy} aria-describedby={`${id}-url-hint`} className="mt-1.5" />
      <p id={`${id}-url-hint`} className="mt-1.5 text-sm text-muted">
        {t.form.urlHint}
      </p>
      <label htmlFor={`${id}-email`} className="mt-5 block font-semibold">
        {t.form.email}
      </label>
      <Input id={`${id}-email`} type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} aria-describedby={`${id}-email-hint`} className="mt-1.5" />
      <p id={`${id}-email-hint`} className="mt-1.5 text-sm text-muted">
        {t.form.emailHint}
      </p>
      {/* só robô preenche */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <p role="alert" className={error ? "mt-4 font-semibold text-critical" : "sr-only"}>
        {error ?? ""}
      </p>
      <Button type="submit" size="lg" disabled={busy} className="mt-5 w-full whitespace-normal">
        {busy ? t.form.busy : t.form.submit}
      </Button>
      <p className="mt-4 font-semibold">{t.form.help}</p>
      <p className="mt-2 text-sm text-muted">{t.form.note}</p>
    </form>
  );
}

/** "Já é cliente?": manda o link do painel para o e-mail da assinatura. */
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
            {t.form.email}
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
