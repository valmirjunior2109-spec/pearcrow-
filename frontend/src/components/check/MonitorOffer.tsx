"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PixelIcon, PixelLoader } from "@/components/ui/Pixel";
import { track } from "@/lib/analytics";
import { deleteTokenKey } from "@/lib/check/types";
import { FOUNDING_NEXT_PRICE, FOUNDING_PRICE_ENDS, FOUNDING_TERMS } from "@/lib/founding";
import { attribution, sendFunnelEvent } from "@/lib/funnel";
import { apiError, type Locale } from "@/lib/i18n";
import { WAITLIST_EMAIL_RE } from "@/lib/waitlist";

const COPY = {
  en: {
    badge: "Pearcrow Monitor · US$ 19/month",
    title: (host: string) => `Check ${host} every day`,
    lead: (problems: number) =>
      problems === 0
        ? "Everything passed today. The next deploy can change that: get an email the day something breaks."
        : `Fix ${problems === 1 ? "this problem" : `these ${problems} problems`}, then know right away if ${problems === 1 ? "it comes" : "they come"} back or something new breaks.`,
    text: "Every day Pearcrow runs this same check on your public pages and emails you only when a NEW problem shows up, compared with the previous day. Nothing that was already broken gets repeated. Fully automatic.",
    scope: "The agent repeats the same tour of your public screens every day, and we only email you about what broke twice in a row. The area behind the login isn't in the monitor yet, because we don't save passwords. US$ 19/month, card via Stripe, cancel yourself anytime at /billing. One subscription covers up to 3 apps monitored with this email.",
    why: `Founding price until ${FOUNDING_PRICE_ENDS.en}, then ${FOUNDING_NEXT_PRICE}/month for new subscribers. Subscribe before and yours stays US$ 19 while you stay subscribed, login flows included when they launch. First payment refundable on request within ${FOUNDING_TERMS.refundDays} days.`,
    includesReport: "Subscribing also unlocks this full report, at no extra cost.",
    email: "Email for the alerts",
    submit: "Turn on daily check · US$ 19/mo",
    sending: "Opening checkout…",
    badEmail: "Enter a valid email address, like you@company.com.",
    error: "We couldn't turn on the monitor. Please try again.",
    pending: (email: string) => `Almost there: confirm in the email we sent to ${email}.`,
    pendingNoMail: "Almost there: we'll email you a confirmation link.",
    pendingHint: "The monitor only starts after you confirm, so no one can sign up someone else's email.",
    active: "This app is already monitored for this email. You'll hear from us when something new breaks.",
  },
  pt: {
    badge: "Pearcrow Monitor · US$ 19/mês",
    title: (host: string) => `Verificar ${host} todo dia`,
    lead: (problems: number) =>
      problems === 0
        ? "Tudo passou hoje. O próximo deploy pode mudar isso: receba um e-mail no dia em que algo quebrar."
        : `Corrija ${problems === 1 ? "este problema" : `estes ${problems} problemas`} e saiba na hora se ${problems === 1 ? "ele voltar" : "eles voltarem"} ou se algo novo quebrar.`,
    text: "Todo dia a Pearcrow roda este mesmo teste nas suas páginas públicas e te avisa por e-mail só quando aparece um problema NOVO, comparado com o dia anterior. O que já estava quebrado não se repete. Tudo automático.",
    scope: "O agente repete o mesmo caminho nas suas telas públicas todo dia, e só avisamos do que quebrou duas vezes seguidas. A área com login ainda não entra no monitor, porque não salvamos senhas. US$ 19/mês no cartão pelo Stripe, cancele sozinho quando quiser em /billing. Uma assinatura cobre até 3 apps monitorados com este e-mail.",
    why: `Preço de fundador até ${FOUNDING_PRICE_ENDS.pt}; depois, ${FOUNDING_NEXT_PRICE}/mês para quem assinar. Assine antes e o seu fica em US$ 19 enquanto seguir assinando, com os fluxos de login inclusos quando entrarem. Primeira mensalidade reembolsável a pedido em até ${FOUNDING_TERMS.refundDays} dias.`,
    includesReport: "Assinando, este relatório completo também abre, sem custo extra.",
    email: "E-mail para os alertas",
    submit: "Ligar verificação diária · US$ 19/mês",
    sending: "Abrindo o pagamento…",
    badEmail: "Digite um e-mail válido, como voce@empresa.com.",
    error: "Não conseguimos ligar o monitor. Tente de novo.",
    pending: (email: string) => `Quase lá: confirme no e-mail que enviamos para ${email}.`,
    pendingNoMail: "Quase lá: vamos te mandar um link de confirmação por e-mail.",
    pendingHint: "O monitor só começa depois da confirmação, para ninguém cadastrar o e-mail de outra pessoa.",
    active: "Este app já é monitorado para este e-mail. Você recebe um aviso quando algo novo quebrar.",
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
 * porque o monitor usa este relatório como a primeira base de comparação. Sem assinatura ativa, vai para o Checkout do Stripe
 * (US$ 19/mês) e o webhook liga o monitor depois do pagamento; com assinatura, liga depois da confirmação por e-mail.
 */
export function MonitorOffer({ checkId, appUrl, locale, problems, locked = false }: { checkId: string; appUrl: string; locale: Locale; problems: number; locked?: boolean }) {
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
      {/* o produto ainda está no começo: o motivo para pagar agora fica junto do botão */}
      <p className="mt-2 flex max-w-2xl items-start gap-2 text-sm font-semibold">
        <PixelIcon name="pass" size={14} className="mt-0.5 shrink-0 text-success" />
        {t.why}
      </p>
      {locked && (
        <p className="mt-2 flex max-w-2xl items-start gap-2 text-sm font-semibold">
          <PixelIcon name="pass" size={14} className="mt-0.5 shrink-0 text-success" />
          {t.includesReport}
        </p>
      )}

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
    </section>
  );
}
