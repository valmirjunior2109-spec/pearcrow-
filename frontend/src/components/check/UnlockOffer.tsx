"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PixelLoader } from "@/components/ui/Pixel";
import { track } from "@/lib/analytics";
import { isProblem, ISSUE_TEXT } from "@/lib/check/issues";
import { REPORT_UNLOCK_PRICES, type LockedIssue } from "@/lib/check/unlock";
import { FOUNDING_TERMS } from "@/lib/founding";
import { attribution, sendFunnelEvent } from "@/lib/funnel";
import { apiError, localePath, type Locale } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/lib/site";

/**
 * O relatório trancado: a lista do que ficou escondido (só tipo e gravidade) e o botão que abre o Stripe Checkout
 * do relatório completo (lib/check/price.ts; pagamento único). Na volta, o relatório confere o pagamento e abre inteiro.
 */

const R = FOUNDING_TERMS.refundDays;

const COPY = {
  en: {
    title: (n: number, notes: number) => `${n} more ${n === 1 ? "problem" : "problems"}${notes ? ` and ${notes} ${notes === 1 ? "note" : "notes"}` : ""} in the full report`,
    lead: "You've seen the most serious problem in full. The full report shows every one of them the same way: the page, the error, the evidence, the steps to reproduce and the prompt ready for Claude Code or Cursor.",
    severity: { fail: "Serious", warn: "Worth a look" },
    impact: {
      security: "Someone could reach something that should be private.",
      crash: "Something on a page may stop responding for your visitors.",
      request: "Data, an image or an action may be missing for your visitors.",
      page: "Visitors who open this page can't use it.",
    },
    hiddenLabel: "Hidden until you unlock",
    includes: [
      "Every problem with evidence and steps to reproduce",
      "The prompt for your coding agent, with all of them",
      "Every page we opened, with status and errors",
      "A GIF replay of the visit, showing where it broke",
      "Re-check after your fixes to confirm them",
    ],
    cta: `Unlock the full report · ${REPORT_UNLOCK_PRICES.en.label}`,
    sending: "Opening checkout…",
    trust: [
      "You pay once, for this report. No subscription, and nothing renews.",
      `Not what you needed? Write to ${SUPPORT_EMAIL} within ${R} days and we refund you.`,
      "The payment happens on Stripe, in your local currency where available. We never see your card.",
    ],
    example: "See a complete example report before you pay",
    error: "We couldn't open the payment. Please try again.",
  },
  pt: {
    title: (n: number, notes: number) => `Mais ${n} ${n === 1 ? "problema" : "problemas"}${notes ? ` e ${notes} ${notes === 1 ? "aviso" : "avisos"}` : ""} no relatório completo`,
    lead: "Você viu o problema mais grave inteiro. O relatório completo mostra todos do mesmo jeito: a página, o erro, a evidência, os passos para reproduzir e o prompt pronto para o Claude Code ou o Cursor.",
    severity: { fail: "Grave", warn: "Vale olhar" },
    impact: {
      security: "Alguém pode chegar a algo que deveria ser privado.",
      crash: "Algo numa página pode parar de responder para os visitantes.",
      request: "Um dado, uma imagem ou uma ação pode faltar para os visitantes.",
      page: "Quem abre esta página não consegue usar.",
    },
    hiddenLabel: "Escondido até desbloquear",
    includes: [
      "Todos os problemas com evidência e passos para reproduzir",
      "O prompt para o seu agente de IA, com todos eles",
      "Todas as páginas que abrimos, com status e erros",
      "Um replay em GIF da visita, mostrando onde quebrou",
      "Teste de novo depois de corrigir, para confirmar",
    ],
    cta: `Desbloquear relatório · ${REPORT_UNLOCK_PRICES.pt.label}`,
    sending: "Abrindo o pagamento…",
    trust: [
      "Você paga uma vez, por este relatório. Sem assinatura, e nada renova.",
      `Não era o que você precisava? Escreva para ${SUPPORT_EMAIL} em até ${R} dias e devolvemos o valor.`,
      "O pagamento acontece no Stripe, em reais e sem IOF. Nunca vemos o seu cartão.",
    ],
    example: "Veja um relatório de exemplo inteiro antes de pagar",
    error: "Não conseguimos abrir o pagamento. Tente de novo.",
  },
} satisfies Record<Locale, unknown>;

export function UnlockOffer({ checkId, hidden, locale }: { checkId: string; hidden: LockedIssue[]; locale: Locale }) {
  const t = COPY[locale];
  const tags = ISSUE_TEXT[locale].kindTag;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seen = useRef(false);

  // quem viu o bloqueio: o topo do funil do relatório pago (o clique no pagamento é o cta_click check_unlock_checkout)
  useEffect(() => {
    if (seen.current) return;
    seen.current = true;
    sendFunnelEvent("offer_view", "unlock");
    track("report_unlock_viewed", { hidden: hidden.length });
  }, [hidden.length]);

  async function unlock() {
    setBusy(true);
    setError(null);
    sendFunnelEvent("cta_click", "check_unlock_checkout");
    track("report_unlock_clicked", { hidden: hidden.length });
    try {
      const response = await fetch(`/api/check/${checkId}/unlock`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ locale, utm: attribution().utm }),
      });
      const body = (await response.json().catch(() => ({}))) as { url?: string; status?: string; error?: { message?: string } };
      if (!response.ok) throw new Error(apiError(locale, body.error, t.error));
      if (body.url) {
        window.location.assign(body.url);
        return;
      }
      // já estava liberado (pago em outra aba): recarrega o relatório inteiro
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={`unlock-${checkId}`} className="rounded-md border-2 border-action bg-card p-5 sm:p-8">
      <h3 id={`unlock-${checkId}`} className="flex items-start gap-2 text-2xl font-bold">
        <LockKeyhole aria-hidden="true" className="mt-1 h-6 w-6 shrink-0 text-accent" />
        {t.title(hidden.filter(isProblem).length, hidden.filter((issue) => !isProblem(issue)).length)}
      </h3>
      <p className="mt-2 max-w-2xl text-muted">{t.lead}</p>

      <ul className="mt-5 grid gap-2" aria-label={t.hiddenLabel}>
        {hidden.map((issue, index) => (
          <li key={index} className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2.5">
            <LockKeyhole aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" />
            <div className="min-w-0 break-words">
              <span className={issue.severity === "fail" ? "font-semibold text-critical" : "font-semibold text-warning"}>{t.severity[issue.severity]}</span>
              <span aria-hidden="true" className="text-muted"> · </span>
              {issue.title ? `${tags[issue.kind]}: ${issue.title}` : tags[issue.kind]}
              {isProblem(issue) && issue.kind !== "other" && <p className="text-sm text-muted">{t.impact[issue.kind]}</p>}
            </div>
            <span aria-hidden="true" className="ml-auto hidden h-3 w-24 max-w-[30%] shrink-0 rounded bg-line sm:block" />
          </li>
        ))}
      </ul>

      <ul className="mt-6 grid gap-2 text-[15px] sm:grid-cols-2">
        {t.includes.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 bg-accent" />
            {item}
          </li>
        ))}
      </ul>

      <div className="mt-6">
        <Button type="button" size="lg" onClick={unlock} disabled={busy} className="w-full sm:w-auto">
          {busy ? (
            <>
              <PixelLoader />
              {t.sending}
            </>
          ) : (
            t.cta
          )}
        </Button>
        <ul className="mt-4 grid max-w-2xl gap-2 text-[15px] text-muted">
          {t.trust.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-success" />
              <span className="min-w-0 break-words">{item}</span>
            </li>
          ))}
        </ul>
        <Link href={localePath(locale, "/check/example")} target="_blank" className="mt-2 inline-flex min-h-11 items-center font-semibold">
          {t.example}
        </Link>
        <p role="alert" className={error ? "mt-2 font-semibold text-critical" : "sr-only"}>
          {error ?? ""}
        </p>
      </div>
    </section>
  );
}
