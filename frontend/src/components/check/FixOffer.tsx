"use client";

import { useEffect, useState, type FormEvent } from "react";
import { GitMerge, Github } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { track } from "@/lib/analytics";
import { deleteTokenKey } from "@/lib/check/types";
import { attribution, sendFunnelEvent } from "@/lib/funnel";
import { apiError, type Locale } from "@/lib/i18n";
import { WAITLIST_EMAIL_RE } from "@/lib/waitlist";

const COPY = {
  en: {
    badge: "Pearcrow Pro · US$ 19/month",
    title: (n: number) => `Let Pearcrow fix ${n === 1 ? "it" : `these ${n} items`} on GitHub`,
    lead: "Connect GitHub and pick the repository. An AI engineer fixes the code, runs your build and opens a pull request. Pearcrow merges it when your checks pass, except security fixes, which wait for you. Fixes unlock after your first 30 days and second payment; to fix it today, use the prompt in the report.",
    points: ["Nothing changes in your code before you pay", "You choose which repositories Pearcrow can access", "Merged only when your repository's checks pass; security fixes always wait for you", "Daily monitoring starts right away", "Bought the US$ 29 report? Subscribe within 14 days and it counts as credit"],
    cta: "Subscribe · US$ 19/mo",
    sending: "Opening checkout…",
    subscribed: "Already subscribed?",
    email: "Your subscription email",
    sendLink: "Email me the link",
    emailed: "Check your inbox: the link to connect GitHub is on its way.",
    error: "We couldn't start the fix. Please try again.",
  },
  pt: {
    badge: "Pearcrow Pro · US$ 19/mês",
    title: (n: number) => `Deixe a Pearcrow corrigir ${n === 1 ? "isso" : `estes ${n} pontos`} no GitHub`,
    lead: "Conecte o GitHub e escolha o repositório. Um engenheiro de IA corrige o código, roda o seu build e abre um pull request. A Pearcrow faz o merge quando os seus checks passarem, menos nas correções de segurança, que esperam você. As correções liberam depois dos primeiros 30 dias e da segunda mensalidade; para corrigir hoje, use o prompt do relatório.",
    points: ["Nada muda no seu código antes do pagamento", "Você escolhe quais repositórios a Pearcrow acessa", "Merge só quando os checks do repositório passam; correções de segurança sempre esperam você", "O monitor diário começa na hora", "Comprou o relatório? Assinando em até 14 dias, o valor vira crédito"],
    cta: "Assinar · US$ 19/mês",
    sending: "Abrindo o pagamento…",
    subscribed: "Já assina?",
    email: "E-mail da assinatura",
    sendLink: "Mandar o link por e-mail",
    emailed: "Confira o e-mail: o link para conectar o GitHub está a caminho.",
    error: "Não conseguimos começar a correção. Tente de novo.",
  },
} satisfies Record<Locale, unknown>;

/**
 * "Corrigir no GitHub" no relatório: só para quem criou o teste, só com problemas, e só quando o GitHub App e o
 * agente estão configurados no servidor (GET /api/fix → available). Sem assinatura: Stripe Checkout e volta em
 * /fix/<id>. Com assinatura: o link vai por e-mail.
 */
export function FixOffer({ checkId, locale, problems }: { checkId: string; locale: Locale; problems: number }) {
  const t = COPY[locale];
  const [token, setToken] = useState<string | null>(null);
  const [available, setAvailable] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "emailed">("idle");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setToken(window.localStorage.getItem(deleteTokenKey(checkId)));
      } catch {
        setToken(null);
      }
    }, 0);
    fetch("/api/fix")
      .then((r) => r.json())
      .then((d: { available?: boolean }) => setAvailable(Boolean(d.available)))
      .catch(() => setAvailable(false));
    return () => clearTimeout(timer);
  }, [checkId]);

  useEffect(() => {
    if (token && available && problems > 0) sendFunnelEvent("offer_view", "fix_github");
  }, [token, available, problems]);

  if (!token || !available || problems === 0) return null;

  async function request(withEmail: string | null) {
    setState("busy");
    setError(null);
    try {
      const response = await fetch("/api/fix", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ checkId, token, email: withEmail, locale, utm: attribution().utm }),
      });
      const data = (await response.json().catch(() => ({}))) as { status?: string; url?: string; error?: { message?: string; code?: string } };
      if (response.ok && data.status === "payment_required" && data.url) {
        sendFunnelEvent("cta_click", "fix_github_checkout");
        track("fix_checkout_started", {});
        window.location.assign(data.url);
        return;
      }
      if (response.ok && data.status === "emailed") {
        setState("emailed");
        return;
      }
      throw new Error(apiError(locale, data.error, t.error));
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
      setState("idle");
    }
  }

  function submitEmail(event: FormEvent) {
    event.preventDefault();
    if (!WAITLIST_EMAIL_RE.test(email.trim())) return;
    void request(email.trim());
  }

  return (
    <section aria-labelledby="fix-offer-title" className="rounded-xl border border-line-strong bg-card p-5 shadow-card sm:p-8">
      <p className="eyebrow">
        <GitMerge aria-hidden="true" className="h-3.5 w-3.5" />
        {t.badge}
      </p>
      <h2 id="fix-offer-title" className="mt-3 text-2xl font-bold sm:text-3xl">
        {t.title(problems)}
      </h2>
      <p className="mt-3 max-w-2xl text-lg">{t.lead}</p>
      <ul className="mt-4 grid gap-2 text-[15px] text-muted sm:grid-cols-2">
        {t.points.map((p) => (
          <li key={p} className="flex gap-2">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
            {p}
          </li>
        ))}
      </ul>
      {state === "emailed" ? (
        <p role="status" className="mt-6 font-semibold">{t.emailed}</p>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          <Button size="lg" onClick={() => void request(null)} disabled={state === "busy"} className="self-start">
            <Github aria-hidden="true" className="h-5 w-5" />
            {state === "busy" ? t.sending : t.cta}
          </Button>
          <form onSubmit={submitEmail} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {t.subscribed}
              <Input type="email" autoComplete="email" placeholder={t.email} aria-label={t.email} value={email} onChange={(e) => setEmail(e.target.value)} className="sm:w-72" />
            </label>
            <Button type="submit" variant="secondary" disabled={state === "busy"}>
              {t.sendLink}
            </Button>
          </form>
        </div>
      )}
      {error && <p role="alert" className="mt-4 font-semibold text-critical">{error}</p>}
    </section>
  );
}
