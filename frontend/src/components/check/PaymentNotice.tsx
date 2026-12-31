import { PixelIcon, PixelLoader } from "@/components/ui/Pixel";
import type { PaymentState } from "@/lib/check/types";
import type { Locale } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/lib/site";

const COPY = {
  en: {
    paid: { title: "Payment confirmed. Your full report is open.", text: "Thank you! We also send the link to the email you used to pay, so you can come back anytime." },
    checking: { title: "Confirming your payment…", text: "This usually takes a few seconds. This page updates by itself: please don't pay again." },
    slow: { title: "We're still confirming your payment", text: `It's taking longer than usual. Please don't pay again: keep this page open, or write to ${SUPPORT_EMAIL} and we'll open your report.` },
    processing: { title: "We're waiting for your payment to clear", text: `As soon as it does, the full report opens on this page and we email you the link. Please don't pay again. Questions? ${SUPPORT_EMAIL}` },
  },
  pt: {
    paid: { title: "Pagamento confirmado. Seu relatório completo está aberto.", text: "Obrigado! Também mandamos o link para o e-mail usado no pagamento, para você voltar quando quiser." },
    checking: { title: "Confirmando seu pagamento…", text: "Costuma levar poucos segundos. Esta página atualiza sozinha: não pague de novo." },
    slow: { title: "Ainda estamos confirmando seu pagamento", text: `Está demorando mais que o normal. Não pague de novo: deixe esta página aberta ou escreva para ${SUPPORT_EMAIL} e abrimos o seu relatório.` },
    processing: { title: "Estamos esperando seu pagamento compensar", text: `O boleto pode levar alguns dias úteis. Assim que compensar, o relatório completo abre nesta página e mandamos o link por e-mail. Não pague de novo. Dúvidas? ${SUPPORT_EMAIL}` },
  },
} satisfies Record<Locale, unknown>;

/** O aviso no topo do relatório para quem volta do Stripe Checkout. slow: a confirmação está demorando. */
export function PaymentNotice({ state, slow, locale }: { state: PaymentState; slow: boolean; locale: Locale }) {
  const t = COPY[locale][state === "checking" && slow ? "slow" : state];
  return (
    <div role="status" className={`flex items-start gap-3 rounded-md border p-4 sm:p-5 ${state === "paid" ? "border-success bg-success-soft" : "border-warning bg-warning-soft"}`}>
      {state === "paid" ? <PixelIcon name="pass" size={16} className="mt-1 shrink-0 text-success" /> : <span className="mt-1 shrink-0 text-warning"><PixelLoader /></span>}
      <div className="min-w-0">
        <p className="font-semibold">{t.title}</p>
        <p className="mt-1 break-words text-[15px]">{t.text}</p>
      </div>
    </div>
  );
}
