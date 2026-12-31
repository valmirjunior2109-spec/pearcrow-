import { escapeHtml } from "@/lib/server/notify";
import { UUID_RE } from "@/lib/server/db";
import { unsubscribe, validUnsubscribeToken } from "@/lib/server/nurture";

export const runtime = "nodejs";

/**
 * O descadastro dos e-mails da lista de espera, pelo link assinado do rodapé (?id=&t=&l=pt).
 *   GET  → uma página com o botão de confirmar (os antivírus de e-mail abrem os links sozinhos: um GET não descadastra).
 *   POST → descadastra. É o que o botão da página envia e o que o Gmail e o Yahoo enviam no "cancelar inscrição"
 *          (List-Unsubscribe-Post: List-Unsubscribe=One-Click, RFC 8058), por isso sem a checagem de origem das outras rotas.
 */

const TEXT = {
  en: {
    title: "Unsubscribe",
    ask: "Stop getting Pearcrow emails at this address?",
    button: "Unsubscribe",
    done: "You're unsubscribed. You won't get any more of these emails. Your spot on the waitlist stays.",
    invalid: "This unsubscribe link isn't valid. Reply to any of our emails and we'll remove you by hand.",
    error: "Something went wrong. Please try again, or reply to any of our emails and we'll remove you by hand.",
  },
  pt: {
    title: "Cancelar inscrição",
    ask: "Parar de receber os e-mails da Pearcrow neste endereço?",
    button: "Cancelar inscrição",
    done: "Pronto, inscrição cancelada. Você não recebe mais estes e-mails. Seu lugar na lista de espera continua.",
    invalid: "Este link não é válido. Responda qualquer e-mail nosso e tiramos você da lista na mão.",
    error: "Algo deu errado. Tente de novo, ou responda qualquer e-mail nosso e tiramos você da lista na mão.",
  },
} as const;

function params(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  const token = url.searchParams.get("t") ?? "";
  const locale = url.searchParams.get("l") === "pt" ? "pt" : "en";
  const valid = UUID_RE.test(id) && validUnsubscribeToken(id, token);
  return { id, token, locale, valid, T: TEXT[locale] } as const;
}

function page(locale: "en" | "pt", title: string, body: string, status = 200): Response {
  const html = `<!doctype html><html lang="${locale === "pt" ? "pt-BR" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)} · Pearcrow</title></head><body style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:80px auto;padding:0 20px;color:#111;line-height:1.5">${body}</body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

export async function GET(request: Request) {
  const { id, token, locale, valid, T } = params(request);
  if (!valid) return page(locale, T.title, `<p>${escapeHtml(T.invalid)}</p>`, 400);
  const action = `?${new URLSearchParams({ id, t: token, ...(locale === "pt" ? { l: "pt" } : {}) })}`;
  return page(
    locale,
    T.title,
    `<p>${escapeHtml(T.ask)}</p><form method="post" action="${escapeHtml(action)}"><button type="submit" style="font:inherit;padding:10px 18px;border-radius:8px;border:0;background:#111;color:#fff;cursor:pointer">${escapeHtml(T.button)}</button></form>`,
  );
}

export async function POST(request: Request) {
  const { id, locale, valid, T } = params(request);
  if (!valid) return page(locale, T.title, `<p>${escapeHtml(T.invalid)}</p>`, 400);
  try {
    const found = await unsubscribe(id);
    if (!found) return page(locale, T.title, `<p>${escapeHtml(T.invalid)}</p>`, 404);
    return page(locale, T.title, `<p>${escapeHtml(T.done)}</p>`);
  } catch (error) {
    console.error("unsubscribe failed", error);
    return page(locale, T.title, `<p>${escapeHtml(T.error)}</p>`, 500);
  }
}
