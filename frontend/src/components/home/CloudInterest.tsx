"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { attribution, sendFunnelEvent } from "@/lib/funnel";
import { apiError, type Locale } from "@/lib/i18n";
import { WAITLIST_EMAIL_RE } from "@/lib/waitlist";

const COPY = {
  en: {
    email: "Your email",
    submit: "Tell me when it opens",
    sending: "Saving…",
    note: "It isn't built yet and nothing is charged. We email you once, when it opens.",
    invalid: "Enter a valid email address, like you@company.com.",
    error: "We couldn't save your email. Please try again.",
    done: "Saved. We'll email you when Cloud opens.",
  },
  pt: {
    email: "Seu e-mail",
    submit: "Me avise quando abrir",
    sending: "Salvando…",
    note: "Ainda não existe e nada é cobrado. Mandamos um e-mail só, quando abrir.",
    invalid: "Digite um e-mail válido, como voce@empresa.com.",
    error: "Não conseguimos salvar seu e-mail. Tente de novo.",
    done: "Salvo. Mandamos um e-mail quando o Cloud abrir.",
  },
} satisfies Record<Locale, unknown>;

/** O interesse no Cloud, que ainda não existe: guarda o e-mail na tabela waitlist com form = "cloud". Não cobra nada. */
export function CloudInterest({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const id = useId();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const mountedAt = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);
  useEffect(() => {
    if (state === "done") done.current?.focus();
  }, [state]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state === "busy") return;
    const value = email.trim();
    if (!WAITLIST_EMAIL_RE.test(value)) {
      setError(t.invalid);
      input.current?.focus();
      return;
    }
    setState("busy");
    setError(null);
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: value, form: "cloud", website, elapsedMs: Date.now() - mountedAt.current, ...attribution() }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: { message?: string; code?: string } };
        setError(apiError(locale, data.error, t.error));
        setState("idle");
        return;
      }
      sendFunnelEvent("cta_click", "cloud_interest");
      setState("done");
    } catch {
      setError(t.error);
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <p ref={done} tabIndex={-1} role="status" className="text-lg font-semibold text-success focus:outline-none">
        {t.done}
      </p>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="block text-[15px] font-semibold">
        {t.email}
      </label>
      <Input
        ref={input}
        id={id}
        name="email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={state === "busy"}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : `${id}-note`}
        className="mt-1"
      />
      {/* só robô preenche */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <input name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-[15px] text-critical">
          {error}
        </p>
      )}
      <Button type="submit" variant="secondary" size="lg" className="mt-3 w-full" disabled={state === "busy"}>
        {state === "busy" ? t.sending : t.submit}
      </Button>
      <p id={`${id}-note`} className="mt-3 text-sm text-muted">
        {t.note}
      </p>
    </form>
  );
}
