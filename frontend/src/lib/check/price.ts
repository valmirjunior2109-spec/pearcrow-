import type { Locale } from "../i18n";

/**
 * O preço do relatório completo, por idioma, na menor unidade da moeda (o Checkout do Stripe cria o item com este valor).
 * É a única oferta do site durante a validação (2026-12-23): pagamento único, sem plano mensal. Todo texto com preço lê daqui.
 * O site em português cobra em reais (sem IOF nem cartão internacional para quem está no Brasil); o inglês cobra em dólar,
 * e o Adaptive Pricing do Stripe mostra o valor na moeda local de quem paga (euro, libra etc.) quando dá.
 */
export const REPORT_UNLOCK_PRICES = {
  en: { amount: 1900, currency: "usd", label: "US$ 19" },
  pt: { amount: 9900, currency: "brl", label: "R$ 99" },
} as const satisfies Record<Locale, { amount: number; currency: string; label: string }>;
