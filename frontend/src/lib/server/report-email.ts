import type Stripe from "stripe";
import { FOUNDING_TERMS } from "@/lib/founding";
import type { Locale } from "@/lib/i18n";
import { SITE_URL, SUPPORT_EMAIL } from "@/lib/site";
import { escapeHtml, sendEmail } from "./notify";

/**
 * O e-mail de quem pagou o relatório completo: o link do relatório, para não depender de a página continuar aberta
 * (no boleto, o pagamento só conclui dias depois). Sai pela volta do Checkout e pelo webhook, o que chegar primeiro;
 * a chave de idempotência do Resend (24 horas) faz os dois caminhos virarem um e-mail só.
 */
const FROM = () => process.env.REPORT_FROM_EMAIL?.trim() || "Pearcrow <alerts@pearcrow.com>";

const MAIL = {
  en: {
    subject: (app: string) => `Your full report for ${app}`,
    fallback: "your app",
    intro: (app: string) => `Thanks for your purchase. The full report for ${app} is open:`,
    cta: "Open the full report",
    next: "Copy the prompt from the report into your coding agent, publish the fixes, then run the check again from the report to confirm them.",
    keep: "Keep this email: anyone with the link can open the report, so share it only with people you trust.",
    help: (days: number) => `Something wrong, or not what you needed? Reply to this email. Refundable on request within ${days} days.`,
  },
  pt: {
    subject: (app: string) => `Seu relatório completo de ${app}`,
    fallback: "seu app",
    intro: (app: string) => `Obrigado pela compra. O relatório completo de ${app} está aberto:`,
    cta: "Abrir o relatório completo",
    next: "Cole o prompt do relatório no seu agente de IA, publique as correções e rode o teste de novo pelo relatório para confirmar.",
    keep: "Guarde este e-mail: quem tem o link consegue abrir o relatório, então mande só para quem você confia.",
    help: (days: number) => `Algo errado, ou não era o que você precisava? Responda este e-mail. Reembolsável a pedido em até ${days} dias.`,
  },
} satisfies Record<Locale, unknown>;

type PaidSession = Pick<Stripe.Checkout.Session, "id" | "currency" | "customer_details" | "metadata">;

/** Manda o link do relatório para o e-mail do Checkout. Devolve false se não enviou (sem e-mail, sem Resend ou erro). */
export async function sendReportEmail(session: PaidSession, checkId: string): Promise<boolean> {
  const to = session.customer_details?.email;
  if (!to) return false;
  // o idioma do Checkout; nas sessões de antes deste metadata, o real só existe no site em português
  const locale: Locale = session.metadata?.locale === "pt" || (!session.metadata?.locale && session.currency === "brl") ? "pt" : "en";
  const T = MAIL[locale];
  const app = session.metadata?.app_host || T.fallback;
  const href = `${SITE_URL}${locale === "pt" ? "/pt" : ""}/check/${checkId}`;
  const rest = [T.next, T.keep, T.help(FOUNDING_TERMS.refundDays)];
  return sendEmail({
    from: FROM(),
    to,
    replyTo: SUPPORT_EMAIL,
    subject: T.subject(app),
    text: [T.intro(app), href, ...rest, "Pearcrow"].join("\n\n"),
    html:
      `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.5;color:#111;max-width:560px">` +
      `<p>${escapeHtml(T.intro(app))}</p>` +
      `<p><a href="${escapeHtml(href)}" style="display:inline-block;background:#017A36;color:#FDF7E6;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">${escapeHtml(T.cta)}</a></p>` +
      `<p style="font-size:13px;color:#555">${escapeHtml(href)}</p>` +
      rest.map((p) => `<p>${escapeHtml(p)}</p>`).join("") +
      `<p>Pearcrow</p></div>`,
    idempotencyKey: `report-${session.id}`,
    tags: [{ name: "kind", value: "report_paid" }],
  });
}
