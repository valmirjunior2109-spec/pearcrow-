"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PixelLoader } from "@/components/ui/Pixel";
import { apiError, type Locale } from "@/lib/i18n";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

const COPY = {
  en: {
    title: "Manage your subscription",
    text: "Cancel your Pearcrow Monitor subscription, change your card or see your invoices. Enter the email you subscribed with and we'll send you a secure link.",
    email: "Email you subscribed with",
    submit: "Email me the link",
    busy: "Sending…",
    sent: "If this email has a subscription, the link is on its way. Check your inbox (and spam).",
    bad: "Enter a valid email address, like you@company.com.",
    error: "We couldn't send the link. Please try again.",
    note: "Canceling stops the next charges; your monitors keep running until the end of the period you paid for.",
  },
  pt: {
    title: "Gerencie sua assinatura",
    text: "Cancele a assinatura do Pearcrow Monitor, troque o cartão ou veja as faturas. Digite o e-mail da assinatura e mandamos um link seguro.",
    email: "E-mail da assinatura",
    submit: "Me mandar o link",
    busy: "Enviando…",
    sent: "Se este e-mail tem assinatura, o link está a caminho. Confira a caixa de entrada (e o spam).",
    bad: "Digite um e-mail válido, como voce@empresa.com.",
    error: "Não conseguimos enviar o link. Tente de novo.",
    note: "Cancelar interrompe as próximas cobranças; os monitores seguem até o fim do período já pago.",
  },
} as const;

/** /billing: pede o link do portal do Stripe por e-mail (cancelar, trocar cartão, faturas). Sem conta nem senha. */
export function BillingForm({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const ids = { email: useId(), error: useId() };
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setError(t.bad);
    setState("busy");
    setError(null);
    try {
      const response = await fetch("/api/billing/portal", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email.trim(), locale, website }) });
      const data = (await response.json().catch(() => ({}))) as { status?: string; error?: { message?: string; code?: string } };
      if (!response.ok || data.status !== "sent") throw new Error(apiError(locale, data.error, t.error));
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
      setState("idle");
    }
  }

  return (
    <div className="container-page max-w-2xl py-14 sm:py-20">
      <h1 className="text-3xl font-bold sm:text-5xl">{t.title}</h1>
      <p className="mt-4 text-lg text-muted">{t.text}</p>
      {state === "sent" ? (
        <p role="status" className="mt-8 rounded-md border border-line bg-surface p-4 text-lg font-semibold">
          {t.sent}
        </p>
      ) : (
        <form onSubmit={(e) => void submit(e)} noValidate className="relative mt-8 max-w-md">
          <label htmlFor={ids.email} className="block font-semibold">
            {t.email}
          </label>
          <Input id={ids.email} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} disabled={state === "busy"} aria-describedby={error ? ids.error : undefined} className="mt-1.5" />
          <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>
          <Button type="submit" size="lg" disabled={state === "busy"} className="mt-4 w-full">
            {state === "busy" ? (
              <>
                <PixelLoader />
                {t.busy}
              </>
            ) : (
              t.submit
            )}
          </Button>
        </form>
      )}
      <p id={ids.error} role="alert" className={error ? "mt-2 font-semibold text-critical" : "sr-only"}>
        {error ?? ""}
      </p>
      <p className="mt-6 text-[15px] text-muted">{t.note}</p>
    </div>
  );
}
