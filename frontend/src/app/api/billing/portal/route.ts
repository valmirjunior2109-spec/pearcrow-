import { emailCloudLinks } from "@/lib/server/cloud";
import { ConfigError } from "@/lib/server/db";
import { escapeHtml, ownerEmail, sendEmail } from "@/lib/server/notify";
import { clientIp, EMAIL_RE, errorJson, hashIp, json } from "@/lib/server/request";
import { billingPortalUrl } from "@/lib/server/subscription";
import { cleanText, crossSite, readJson } from "@/lib/server/waitlist";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

/** Pedidos por IP numa janela curta (na memória da instância: basta para frear um script). */
const MAX_PER_WINDOW = 5;
const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();

const MAIL = {
  en: {
    subject: "Manage your Pearcrow Monitor subscription",
    intro: "Use this link to cancel your subscription, change your card or see your invoices. It works for a short time and only for you.",
    cta: "Manage my subscription",
    ignore: "Didn't ask for this? Ignore this email and nothing changes.",
  },
  pt: {
    subject: "Gerencie sua assinatura do Pearcrow Monitor",
    intro: "Use este link para cancelar a assinatura, trocar o cartão ou ver as faturas. Ele vale por pouco tempo e só para você.",
    cta: "Gerenciar minha assinatura",
    ignore: "Não pediu isso? Ignore este e-mail e nada muda.",
  },
} as const;

/**
 * POST { email, locale?, website } → { status: "sent" } sempre (não revela se o e-mail tem assinatura).
 * Se tiver, manda para ESSE e-mail o link do portal do Stripe (cancelar, trocar cartão, faturas): só quem lê a caixa
 * de entrada entra no portal. Tudo automático, sem e-mail para o fundador.
 */
export async function POST(request: Request) {
  if (crossSite(request)) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const body = await readJson(request, 1024);
  if (!body) return errorJson("Send a JSON body.", 400, "BAD_REQUEST");
  if (cleanText(body.website, 200)) return json({ status: "sent" });
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) return errorJson("Enter a valid email address, like you@company.com.", 400, "INVALID_EMAIL");
  const locale = body.locale === "pt" ? "pt" : "en";

  const ip = hashIp(clientIp(request));
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return errorJson("Too many attempts from this network. Please try again later.", 429, "RATE_LIMITED");
  hits.set(ip, [...recent, now]);

  try {
    const url = await billingPortalUrl(email, `${SITE_URL}${locale === "pt" ? "/pt" : ""}/billing`);
    if (url) {
      const T = MAIL[locale];
      await sendEmail({
        from: process.env.MONITOR_FROM_EMAIL?.trim() || "Pearcrow Monitor <alerts@pearcrow.com>",
        to: email,
        replyTo: ownerEmail(),
        subject: T.subject,
        text: `${T.intro}\n\n${T.cta}: ${url}\n\n${T.ignore}`,
        html: `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.5;color:#111;max-width:560px"><p>${escapeHtml(T.intro)}</p><p><a href="${escapeHtml(url)}" style="display:inline-block;background:#15171C;color:#FFFFFF;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">${escapeHtml(T.cta)}</a></p><p style="font-size:13px;color:#555">${escapeHtml(T.ignore)}</p></div>`,
      });
    }
    // o Pearcrow Cloud se gerencia no próprio painel ("Manage subscription"): manda o link dele
    await emailCloudLinks(email, locale);
    return json({ status: "sent" });
  } catch (error) {
    if (error instanceof ConfigError) return errorJson("This isn't available right now.", 503, "NOT_CONFIGURED");
    console.error("billing portal failed", error);
    return errorJson("We couldn't send the link. Please try again.", 500, "BILLING_ERROR");
  }
}
