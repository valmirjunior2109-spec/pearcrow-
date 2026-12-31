"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PixelIcon, PixelLoader } from "@/components/ui/Pixel";
import { track } from "@/lib/analytics";
import { deleteTokenKey } from "@/lib/check/types";
import { PRICING_ANCHOR, PRO_PRICE } from "@/lib/founding";
import { attribution, sendFunnelEvent } from "@/lib/funnel";
import { apiError, localePath, type Locale } from "@/lib/i18n";
import { WAITLIST_EMAIL_RE } from "@/lib/waitlist";

const COPY = {
  en: {
    badge: "Pearcrow Monitor · Free for one app",
    title: (host: string) => `Watch ${host} every day`,
    lead: (problems: number) =>
      problems === 0
        ? "Everything passed today. The next deploy can change that: get an email the day something breaks."
        : `Fix ${problems === 1 ? "this problem" : `these ${problems} problems`}, and we'll tell you if ${problems === 1 ? "it comes" : "they come"} back or something new breaks.`,
    text: "Every day Pearcrow runs this check on your public pages, on its own. When a NEW problem shows up, you get an email with the error and the fix prompt for Claude Code or Cursor. What was already broken isn't repeated.",
    scope: "The area behind the login isn't in the daily check yet, because we don't save passwords. Every email has a link to stop.",
    email: "Email for the alerts",
    submit: "Turn on daily check, free",
    sending: "Turning on…",
    badEmail: "Enter a valid email address, like you@company.com.",
    error: "We couldn't turn on the monitor. Please try again.",
    pending: (email: string) => `Almost there: confirm in the email we sent to ${email}.`,
    pendingNoMail: "We couldn't send the confirmation email. Reload the page and try again.",
    pendingHint: "The monitor only starts after you confirm, so no one can sign up someone else's email. Can't find it? Check your spam folder.",
    active: "This app is already monitored for this email. You'll hear from us when something new breaks.",
    cloudLead: `Want the errors your visitors hit, as they happen? That's Pearcrow Cloud, planned at ${PRO_PRICE}/month. It isn't built yet.`,
    cloudLink: "Tell me when it opens",
  },
  pt: {
    badge: "Pearcrow Monitor · Grátis para um app",
    title: (host: string) => `Vigiar ${host} todo dia`,
    lead: (problems: number) =>
      problems === 0
        ? "Tudo passou hoje. O próximo deploy pode mudar isso: receba um e-mail no dia em que algo quebrar."
        : `Corrija ${problems === 1 ? "este problema" : `estes ${problems} problemas`}, e a gente avisa se ${problems === 1 ? "ele voltar" : "eles voltarem"} ou se algo novo quebrar.`,
    text: "Todo dia a Pearcrow roda este teste nas suas páginas públicas, sozinha. Quando aparece um problema NOVO, você recebe um e-mail com o erro e o prompt de correção para o Claude Code ou o Cursor. O que já estava quebrado não se repete.",
    scope: "A área com login ainda não entra no teste diário, porque não salvamos senhas. Todo e-mail tem um link para parar.",
    email: "E-mail para os alertas",
    submit: "Ligar teste diário, grátis",
    sending: "Ligando…",
    badEmail: "Digite um e-mail válido, como voce@empresa.com.",
    error: "Não conseguimos ligar o monitor. Tente de novo.",
    pending: (email: string) => `Quase lá: confirme no e-mail que enviamos para ${email}.`,
    pendingNoMail: "Não conseguimos enviar o e-mail de confirmação. Recarregue a página e tente de novo.",
    pendingHint: "O monitor só começa depois da confirmação, para ninguém cadastrar o e-mail de outra pessoa. Não achou? Veja no spam.",
    active: "Este app já é monitorado para este e-mail. Você recebe um aviso quando algo novo quebrar.",
    cloudLead: `Quer ver os erros que seus visitantes encontram, na hora? Isso é o Pearcrow Cloud, com preço previsto de ${PRO_PRICE}/mês. Ele ainda não existe.`,
    cloudLink: "Me avise quando abrir",
  },
} satisfies Record<Locale, unknown>;

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/**
 * O monitor contínuo, oferecido no relatório: só para quem criou o teste (o token de apagar está neste navegador),
 * porque o monitor usa este relatório como a primeira base de comparação. Um app por e-mail é grátis e liga depois da
 * confirmação por e-mail. Com MONITOR_FREE desligado (lib/founding.ts), a API manda para o Checkout do Stripe.
 */
export function MonitorOffer({ checkId, appUrl, locale, problems }: { checkId: string; appUrl: string; locale: Locale; problems: number }) {
  const t = COPY[locale];
  const ids = { email: useId(), error: useId(), honeypot: useId() };
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "pending" | "active">("idle");
  const [emailed, setEmailed] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedAt = useRef(0);
  const statusRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    mountedAt.current = Date.now();
    const timer = setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(deleteTokenKey(checkId));
        setToken(stored);
        // quem viu a oferta: o topo do funil pago (o clique no pagamento é o cta_click check_monitor_checkout)
        if (stored) sendFunnelEvent("offer_view", problems === 0 ? "monitor_clean" : "monitor_problems");
      } catch {
        setToken(null);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [checkId, problems]);

  useEffect(() => {
    if (state === "pending" || state === "active") statusRef.current?.focus();
  }, [state]);

  if (!token) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state === "busy") return;
    if (!WAITLIST_EMAIL_RE.test(email.trim())) {
      setError(t.badEmail);
      return;
    }
    setState("busy");
    setError(null);
    try {
      const response = await fetch("/api/monitors", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ checkId, token, email: email.trim(), locale, website, utm: attribution().utm, elapsedMs: Date.now() - mountedAt.current }),
      });
      const data = (await response.json().catch(() => ({}))) as { status?: string; emailed?: boolean; url?: string; error?: { message?: string; code?: string } };
      if (response.ok && data.status === "payment_required" && data.url) {
        sendFunnelEvent("cta_click", "check_monitor_checkout");
        track("monitor_checkout_started", {});
        window.location.assign(data.url);
        return;
      }
      if (!response.ok || (data.status !== "pending" && data.status !== "active")) throw new Error(apiError(locale, data.error, t.error));
      sendFunnelEvent("cta_click", "check_monitor_on");
      track("monitor_requested", { status: data.status });
      setEmailed(data.emailed !== false);
      setState(data.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
      setState("idle");
    }
  }

  const busy = state === "busy";

  return (
    <section aria-labelledby={`${ids.email}-title`} className="rounded-md border-2 border-success bg-card p-5 sm:p-8">
      <p className="flex items-center gap-2 font-pixel text-sm text-success">
        <BellRing aria-hidden="true" className="h-4 w-4" />
        {t.badge}
      </p>
      <h2 id={`${ids.email}-title`} className="mt-2 break-words text-2xl font-bold sm:text-3xl">
        {t.title(hostOf(appUrl))}
      </h2>
      <p className="mt-3 max-w-2xl text-lg font-semibold">{t.lead(problems)}</p>
      <p className="mt-2 max-w-2xl text-lg text-muted">{t.text}</p>
      <p className="mt-2 max-w-2xl text-sm text-muted">{t.scope}</p>

      {state === "pending" || state === "active" ? (
        <div className="mt-5 rounded-md border border-line bg-surface p-4">
          <p ref={statusRef} tabIndex={-1} role="status" className="flex items-start gap-2 text-lg font-semibold focus:outline-none">
            <PixelIcon name="pass" size={16} className="mt-1.5 shrink-0 text-success" />
            {state === "active" ? t.active : emailed ? t.pending(email.trim()) : t.pendingNoMail}
          </p>
          {state === "pending" && <p className="mt-1 text-muted">{t.pendingHint}</p>}
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="relative mt-5 flex max-w-xl flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor={ids.email} className="block text-[15px] font-semibold">
              {t.email}
            </label>
            <Input
              id={ids.email}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              disabled={busy}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? ids.error : undefined}
              className="mt-1"
            />
          </div>
          <Button type="submit" size="lg" disabled={busy} className="w-full sm:w-auto">
            {busy ? (
              <>
                <PixelLoader />
                {t.sending}
              </>
            ) : (
              t.submit
            )}
          </Button>
          {/* só robô preenche: fica fora da tela e fora da ordem do Tab */}
          <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
            <label htmlFor={ids.honeypot}>Website</label>
            <input id={ids.honeypot} type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>
        </form>
      )}
      <p id={ids.error} role="alert" className={error ? "mt-2 font-semibold text-critical" : "sr-only"}>
        {error ?? ""}
      </p>
      <div className="mt-6 max-w-xl border-t border-line pt-5">
        <p className="text-[15px]">{t.cloudLead}</p>
        <a href={localePath(locale, `/#${PRICING_ANCHOR}`)} data-cta="report_cloud" className="inline-flex min-h-11 items-center font-semibold">
          {t.cloudLink}
        </a>
      </div>
    </section>
  );
}
