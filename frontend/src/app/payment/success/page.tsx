import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { BILLING_PATH, FOUNDING_CUSTOMERS_PRODUCT, FOUNDING_TERMS, FOUNDING_TERMS_ANCHOR } from "@/lib/founding";
import { stripe } from "@/lib/server/stripe";

export const metadata: Metadata = {
  title: "Welcome to Pearcrow Monitor",
  robots: { index: false, follow: false },
};

/**
 * Depois do Stripe Checkout do Pearcrow Monitor. Lê a sessão no Stripe só para mostrar o status; quem grava a
 * assinatura e liga o monitor é o webhook. Modo "subscription" = o Monitor (com monitor_id quando veio de um relatório);
 * modo "setup" = as reservas de um modelo anterior (US$ 0 até o lançamento). ?l=pt = em português.
 */
async function sessionSummary(sessionId: string | undefined) {
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;
  try {
    const session = await stripe().checkout.sessions.retrieve(sessionId);
    if (session.metadata?.product !== FOUNDING_CUSTOMERS_PRODUCT) return null;
    return {
      mode: session.mode,
      complete: session.status === "complete",
      email: session.customer_details?.email ?? null,
      fromReport: Boolean(session.metadata?.monitor_id),
    };
  } catch {
    return null;
  }
}

const COPY = {
  en: {
    subscribed: "Your monitor is on.",
    subscribedNoMonitor: "You're subscribed.",
    reserved: "Your spot is reserved.",
    confirming: "We're confirming your payment",
    fallback: "Pearcrow Monitor",
    thanks: (email: string | null) => `Thank you. Pearcrow will check your app every day${email ? ` and email ${email}` : ""} only when something new breaks.`,
    thanksNoMonitor: (email: string | null) => `Thank you. Now turn on the monitor for your app: run the free check and, on the report, turn on the daily monitor${email ? ` with ${email}` : " with the email you paid with"}. It turns on right after you confirm by email, with no second payment.`,
    reservedText: (email: string | null) => `You haven't been charged. ${email ? `We'll write to ${email} before your first charge.` : "We'll email you before your first charge."}`,
    confirmingText: "Your payment is still being confirmed. Refresh this page in a minute.",
    fallbackText: "If you just subscribed, thank you. You'll get a confirmation from Stripe by email.",
    nextTitle: "What happens next",
    next: [
      "Tomorrow's run compares your app with the report you just saw. You get an email only if something NEW breaks.",
      "Every alert email has a link to stop that monitor.",
      "To add another app, run the free check and turn on the monitor with the same email. One subscription covers up to 3 apps.",
    ],
    run: "Run a check",
    manage: "Cancel, change your card or see invoices anytime at",
    refund: `Your first payment is refundable on request within ${FOUNDING_TERMS.refundDays} days.`,
    terms: "Full terms",
    back: "Back to Pearcrow",
    reservedNote: `Your reservation is from an earlier model: you're charged nothing before we email you at least ${FOUNDING_TERMS.noticeDays} days before a first charge.`,
  },
  pt: {
    subscribed: "Seu monitor está ligado.",
    subscribedNoMonitor: "Assinatura feita.",
    reserved: "Sua vaga está reservada.",
    confirming: "Estamos confirmando seu pagamento",
    fallback: "Pearcrow Monitor",
    thanks: (email: string | null) => `Obrigado. A Pearcrow vai verificar seu app todo dia${email ? ` e escrever para ${email}` : ""} só quando algo novo quebrar.`,
    thanksNoMonitor: (email: string | null) => `Obrigado. Agora ligue o monitor no seu app: faça o teste grátis e, no relatório, ligue o monitor diário${email ? ` com ${email}` : " com o e-mail do pagamento"}. Ele liga logo depois da confirmação por e-mail, sem pagar de novo.`,
    reservedText: (email: string | null) => `Você não foi cobrado. ${email ? `Vamos escrever para ${email} antes da primeira cobrança.` : "Vamos te avisar por e-mail antes da primeira cobrança."}`,
    confirmingText: "Seu pagamento ainda está sendo confirmado. Atualize esta página em um minuto.",
    fallbackText: "Se você acabou de assinar, obrigado. O Stripe vai te mandar a confirmação por e-mail.",
    nextTitle: "O que acontece agora",
    next: [
      "A verificação de amanhã compara seu app com o relatório que você acabou de ver. Você só recebe e-mail se algo NOVO quebrar.",
      "Todo e-mail de alerta tem um link para parar aquele monitor.",
      "Para outro app, faça o teste grátis e ligue o monitor com o mesmo e-mail. Uma assinatura cobre até 3 apps.",
    ],
    run: "Fazer um teste",
    manage: "Cancele, troque o cartão ou veja as faturas quando quiser em",
    refund: `A primeira mensalidade é reembolsável a pedido em até ${FOUNDING_TERMS.refundDays} dias.`,
    terms: "Termos completos (em inglês)",
    back: "Voltar para a Pearcrow",
    reservedNote: `Sua reserva é de um modelo anterior: você não é cobrado antes de receber um e-mail nosso com pelo menos ${FOUNDING_TERMS.noticeDays} dias de antecedência.`,
  },
};

export default async function PaymentSuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string; l?: string }> }) {
  const { session_id, l } = await searchParams;
  const pt = l === "pt";
  const t = COPY[pt ? "pt" : "en"];
  const prefix = pt ? "/pt" : "";
  const summary = await sessionSummary(session_id);
  const subscribed = Boolean(summary?.complete && summary.mode === "subscription");
  const withMonitor = subscribed && summary?.fromReport;
  // reservas de um modelo anterior (cartão guardado, US$ 0): só aparecem se alguém voltar a um link antigo
  const reserved = Boolean(summary?.complete && summary.mode === "setup");
  const email = summary?.email ?? null;

  const title = withMonitor ? t.subscribed : subscribed ? t.subscribedNoMonitor : reserved ? t.reserved : summary ? t.confirming : t.fallback;
  const text = withMonitor ? t.thanks(email) : subscribed ? t.thanksNoMonitor(email) : reserved ? t.reservedText(email) : summary ? t.confirmingText : t.fallbackText;

  return (
    <div lang={pt ? "pt-BR" : "en"} className="container-page max-w-3xl py-14 sm:py-20">
      <LogoMark size={64} />
      <h1 className="mt-6 text-3xl font-bold sm:text-5xl">{title}</h1>
      <p className="mt-4 text-lg">{text}</p>

      {subscribed && !withMonitor && (
        <p className="mt-6">
          <Link href={`${prefix}/check`} className="font-semibold">
            {t.run}
          </Link>
        </p>
      )}

      {withMonitor && (
        <>
          <h2 className="mt-10 text-xl font-semibold">{t.nextTitle}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-6 text-[17px]">
            {t.next.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        </>
      )}
      {reserved && <p className="mt-8">{t.reservedNote}</p>}
      <p className="mt-8">
        {t.manage} <Link href={`${prefix}${BILLING_PATH}`}>{`${prefix}${BILLING_PATH}`}</Link>. {t.refund} <Link href={`/terms#${FOUNDING_TERMS_ANCHOR}`}>{t.terms}</Link>.
      </p>
      <p className="mt-6">
        <Link href={pt ? "/pt" : "/"}>{t.back}</Link>
      </p>
    </div>
  );
}
