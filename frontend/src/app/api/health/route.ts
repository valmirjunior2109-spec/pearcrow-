import { json } from "@/lib/server/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Which settings reached the server (yes or no, never the values), to check a new deploy without opening the Vercel dashboard. */
export function GET() {
  const has = (name: string) => Boolean(process.env[name]?.trim());
  return json({
    status: "ok",
    env: {
      supabaseUrl: has("SUPABASE_URL") || has("NEXT_PUBLIC_SUPABASE_URL"),
      supabaseServiceRoleKey: has("SUPABASE_SERVICE_ROLE_KEY"),
      supabaseAnonKey: has("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
      adminEmail: has("ADMIN_EMAIL") || has("ADMIN_EMAILS"),
      stripeSecretKey: has("STRIPE_SECRET_KEY"),
      stripeWebhookSecret: has("STRIPE_WEBHOOK_SECRET") || has("STRIPE_FOUNDING_WEBHOOK_SECRET"),
      // without these two, the weekly email doesn't go out
      resendApiKey: has("RESEND_API_KEY"),
      cronSecret: has("CRON_SECRET"),
    },
    vercelEnv: process.env.VERCEL_ENV ?? "local",
  });
}
