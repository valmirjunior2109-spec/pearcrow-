"use client";

import { useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PixelLoader } from "@/components/ui/Pixel";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { conversionContext } from "@/lib/attribution";
import { attribution, sendFunnelEvent } from "@/lib/funnel";
import { deleteTokenKey } from "@/lib/check/types";
import { apiError, localePath, type Locale } from "@/lib/i18n";

const COPY = {
  en: {
    needUrl: "Enter your app's URL, like myapp.vercel.app.",
    startError: "We couldn't start the check. Please try again.",
    form: "Check your app",
    url: "Your app's URL",
    urlPlaceholder: "myapp.vercel.app",
    starting: "Starting…",
    submit: "Check my app free",
    note: "Free · No sign-up, no email · Read-only: we never log in, submit forms or change anything · By running it, you confirm the app is yours or you're allowed to test it",
  },
  pt: {
    needUrl: "Digite a URL do seu app, como meuapp.vercel.app.",
    startError: "Não conseguimos começar o teste. Tente de novo.",
    form: "Teste seu app",
    url: "URL do seu app",
    urlPlaceholder: "meuapp.vercel.app",
    starting: "Começando…",
    submit: "Testar meu app grátis",
    note: "Grátis · Sem cadastro e sem e-mail · Só leitura: nunca fazemos login, enviamos formulários ou mudamos nada · Ao testar, você confirma que o app é seu ou que tem permissão para testá-lo",
  },
} satisfies Record<Locale, unknown>;

/**
 * O teste grátis: só a URL do app → POST /api/check → o relatório em /check/[id]. Sem e-mail: desde dezembro de 2026
 * não há lista de espera, e o caminho depois do relatório é o plano pago (Founding Customers).
 */
/**
 * Por que o teste não começou (URL vazia, inválida, bloqueada, limite, erro do servidor ou da rede): vai para o funil
 * como cta_click "check_fail_<código>", sem migração no banco, e o painel do admin conta cada motivo.
 */
function checkFailed(code: string) {
  const reason = code.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 28);
  sendFunnelEvent("cta_click", `check_fail_${reason}`);
}

const noSubscribe = () => () => {};
const readPrefill = () => new URLSearchParams(window.location.search).get("url")?.trim().slice(0, 2048) ?? "";

export function CheckForm({ source, className, locale = "en", submitLabel, placeholder }: { source: string; className?: string; locale?: Locale; submitLabel?: string; placeholder?: string }) {
  const t = COPY[locale];
  const ids = { url: useId(), error: useId(), note: useId() };
  const router = useRouter();
  // um link de convite (/check?url=...) chega com a URL do app já preenchida: o dono só clica em testar
  const prefill = useSyncExternalStore(noSubscribe, readPrefill, () => "");
  const [typed, setUrl] = useState<string | null>(null);
  const url = typed ?? prefill;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    sendFunnelEvent("cta_click", `check_${source}`);
    if (!url.trim()) {
      checkFailed("empty");
      setError(t.needUrl);
      inputRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url, locale, allowed: true, ...attribution(), ...conversionContext() }) });
      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        deleteToken?: string;
        error?: { message?: string; code?: string };
      };
      if (!response.ok || !data.id) {
        checkFailed(data.error?.code ?? `http_${response.status}`);
        throw new Error(apiError(locale, data.error, t.startError));
      }
      // só este navegador pode apagar o relatório depois
      try {
        if (data.deleteToken) window.localStorage.setItem(deleteTokenKey(data.id), data.deleteToken);
      } catch {
        // sem armazenamento: o relatório funciona igual, só sem o botão de apagar
      }
      track("app_check_started", { source });
      router.push(localePath(locale, `/check/${data.id}`));
    } catch (err) {
      if (err instanceof TypeError) checkFailed("network");
      setError(err instanceof Error ? err.message : t.startError);
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <form onSubmit={submit} noValidate className={cn("text-left", className)} aria-label={t.form}>
      <label htmlFor={ids.url} className="sr-only">
        {t.url}
      </label>
      <div
        className={cn(
          "flex flex-col gap-2 rounded-xl border bg-card p-2 shadow-[0_10px_28px_-10px_hsl(var(--shadow-color)/0.2)]",
          "focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-[var(--focus)]",
          error ? "border-2 border-critical focus-within:outline-critical" : "border-line-strong",
        )}
      >
        <input
          ref={inputRef}
          id={ids.url}
          type="url"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={2048}
          placeholder={placeholder ?? t.urlPlaceholder}
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            if (error) setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={[error ? ids.error : null, ids.note].filter(Boolean).join(" ")}
          disabled={busy}
          className="min-h-12 w-full min-w-0 flex-1 rounded-sm bg-transparent px-3 font-mono text-base text-ink placeholder:text-muted focus-visible:outline-none disabled:cursor-not-allowed"
        />
        <div className="flex flex-col gap-2 border-t border-line pt-2 sm:flex-row sm:items-center sm:justify-end">
        <Button type="submit" size="lg" disabled={busy} className="sm:min-w-[12rem]">
          {busy ? (
            <>
              <PixelLoader />
              {t.starting}
            </>
          ) : (
            <>
              {submitLabel ?? t.submit}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </>
          )}
        </Button>
        </div>
      </div>
      <p id={ids.error} role="alert" className={error ? "mt-2 font-semibold text-critical" : "sr-only"}>
        {error ?? ""}
      </p>
      <p id={ids.note} className="mt-2 text-center text-sm text-muted">
        {t.note}
      </p>
    </form>
  );
}
