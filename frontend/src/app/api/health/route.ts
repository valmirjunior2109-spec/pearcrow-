import { ownerEmail } from "@/lib/server/notify";
import { json } from "@/lib/server/request";
import { SUPPORT_EMAIL } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Diagnóstico da configuração: diz só SE cada variável chegou ao servidor (sim ou não),
 * nunca o valor. Serve para conferir um deploy novo sem abrir o painel da Vercel.
 */
export function GET() {
  const has = (name: string) => Boolean(process.env[name]?.trim());
  // O prefixo diz o tipo de valor (sk_live, rk_test, price_, prod_, plink_…) sem revelar nada dele.
  const prefix = (name: string) => process.env[name]?.trim().match(/^(?:[a-z]+_(?:live|test)_|[a-z]+_|https?:)/)?.[0] ?? null;
  return json({
    status: "ok",
    env: {
      supabaseUrl: has("SUPABASE_URL") || has("NEXT_PUBLIC_SUPABASE_URL"),
      supabaseServiceRoleKey: has("SUPABASE_SERVICE_ROLE_KEY"),
      supabaseAnonKey: has("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
      adminEmail: has("ADMIN_EMAIL") || has("ADMIN_EMAILS"),
      stripeSecretKey: has("STRIPE_SECRET_KEY"),
      stripeFoundingCustomersPriceId: has("STRIPE_FOUNDING_CUSTOMERS_PRICE_ID"),
      stripeFoundingWebhookSecret: has("STRIPE_FOUNDING_WEBHOOK_SECRET"),
      // sem ela nenhum e-mail sai (nem o link do relatório pago), e o site não mostra erro
      resendApiKey: has("RESEND_API_KEY"),
      feedbackToEmail: has("FEEDBACK_TO_EMAIL"),
      // o destino dos feedbacks é a caixa de suporte do site? (sem mostrar o endereço)
      feedbackToSupport: ownerEmail().toLowerCase() === SUPPORT_EMAIL.toLowerCase(),
    },
    kind: {
      stripeSecretKey: prefix("STRIPE_SECRET_KEY"),
      stripeFoundingCustomersPriceId: prefix("STRIPE_FOUNDING_CUSTOMERS_PRICE_ID"),
    },
    vercelEnv: process.env.VERCEL_ENV ?? "local",
  });
}
