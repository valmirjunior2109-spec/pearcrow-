"use client";

import { REPORT_UNLOCK_PRICES } from "@/lib/check/price";
import { useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PixelLoader } from "@/components/ui/Pixel";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { conversionContext } from "@/lib/attribution";
import { attribution, sendFunnelEvent } from "@/lib/funnel";
import { deleteTokenKey } from "@/lib/check/types";
import { EXAMPLE_REPORT_PATH } from "@/lib/check/example";
import { apiError, localePath, type Locale } from "@/lib/i18n";

const COPY = {
  en: {
    needUrl: "The field is still empty. Paste your published app's link, like myapp.vercel.app.",
    startError: "We couldn't start the check. Please try again.",
    form: "Check your app",
    url: "Your app's link",
    eg: "e.g.",
    urlPlaceholder: "myapp.vercel.app",
    starting: "Starting…",
    submit: "Check my app free",
    note: `See the most serious problem in full, free. Pay ${REPORT_UNLOCK_PRICES.en.label} only if you want the others. Nothing is sent or changed in your app.`,
    example: "See an example report",
    allowed: "By running it, you confirm the app is yours or you're allowed to test it.",
    login: {
      open: "Also test the area behind the login (optional)",
      lead: "Use a test account, never your own. The agent signs in once, with email and password, and uses the inside of the app without sending or changing data.",
      user: "Test account email or username",
      password: "Test account password",
      privacy: "We use the account only during this test and never save it. The names of the screens and buttons it finds inside do appear in the report.",
      both: "Fill in both the email and the password, or leave both empty.",
    },
  },
  pt: {
    needUrl: "O campo ainda está vazio. Cole o link do seu app publicado, como meuapp.vercel.app.",
    startError: "Não conseguimos começar o teste. Tente de novo.",
    form: "Teste seu app",
    url: "Link do seu app",
    eg: "ex.:",
    urlPlaceholder: "meuapp.vercel.app",
    starting: "Começando…",
    submit: "Testar meu app grátis",
    note: `Veja o problema mais grave inteiro, de graça. Pague ${REPORT_UNLOCK_PRICES.pt.label} só se quiser os outros. Nada é enviado ou mudado no seu app.`,
    example: "Ver um relatório de exemplo",
    allowed: "Ao testar, você confirma que o app é seu ou que tem permissão para testá-lo.",
    login: {
      open: "Testar também a área com login (opcional)",
      lead: "Use uma conta de teste, nunca a sua. O agente entra uma vez, com e-mail e senha, e usa o app por dentro sem enviar nem mudar dados.",
      user: "E-mail ou usuário da conta de teste",
      password: "Senha da conta de teste",
      privacy: "Usamos a conta só durante este teste e nunca a salvamos. Os nomes das telas e botões que ele achar lá dentro aparecem no relatório.",
      both: "Preencha o e-mail e a senha, ou deixe os dois vazios.",
    },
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

export function CheckForm({ source, className, locale = "en", submitLabel, placeholder, showExample = true }: { source: string; className?: string; locale?: Locale; submitLabel?: string; placeholder?: string; showExample?: boolean }) {
  const t = COPY[locale];
  const ids = { url: useId(), error: useId(), note: useId() };
  const router = useRouter();
  // um link de convite (/check?url=...) chega com a URL do app já preenchida: o dono só clica em testar
  const prefill = useSyncExternalStore(noSubscribe, readPrefill, () => "");
  const [typed, setUrl] = useState<string | null>(null);
  const url = typed ?? prefill;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // a conta de teste vive só neste componente: some ao sair da página
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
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
    if (Boolean(user.trim()) !== Boolean(password)) {
      setError(t.login.both);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url, locale, allowed: true, ...(password && { login: { user: user.trim(), password } }), ...attribution(), ...conversionContext() }) });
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
      track("app_check_started", { source, login: Boolean(password) });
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
      {/* rótulo à vista e "ex.:" no campo: sem eles, o exemplo parecia já preenchido e a pessoa clicava com o campo vazio */}
      <label htmlFor={ids.url} className="mb-1.5 block text-[15px] font-semibold text-ink">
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
          placeholder={`${t.eg} ${placeholder ?? t.urlPlaceholder}`}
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
        {t.note} {t.allowed}
      </p>
      {/* sendFunnelEvent aqui, e não data-cta: nem toda página com o formulário tem o WaitlistTracker */}
      {showExample && (
        <p className="mt-1 text-center">
          <Link href={localePath(locale, EXAMPLE_REPORT_PATH)} onClick={() => sendFunnelEvent("cta_click", "example_report")} className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold">
            {t.example}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </p>
      )}
      <details className="group mx-auto w-full max-w-xl text-center">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-accent [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">
            ›
          </span>
          {t.login.open}
        </summary>
        <div className="ph-no-capture mt-2 rounded-md border border-line bg-card p-4 text-left">
          <p className="text-sm text-muted">{t.login.lead}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {t.login.user}
              <Input type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={254} value={user} onChange={(e) => setUser(e.target.value)} disabled={busy} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {t.login.password}
              <Input type="password" autoComplete="new-password" maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
            </label>
          </div>
          <p className="mt-3 text-sm text-muted">{t.login.privacy}</p>
        </div>
      </details>
    </form>
  );
}
