/**
 * Um e-mail para o fundador, via Resend (API HTTP, sem dependência nova), com o mesmo remetente e destino do
 * feedback da home. Sem RESEND_API_KEY, não envia: quem chama guarda a cópia no banco de qualquer jeito.
 */

/**
 * Para onde vai: FEEDBACK_TO_EMAIL; sem ela, o e-mail do dono (ADMIN_EMAIL, o mesmo que entra no /admin; o
 * primeiro, se houver vários separados por vírgula); sem os dois, a caixa antiga do projeto.
 */
export function ownerEmail(): string {
  const admin = (process.env.ADMIN_EMAIL || process.env.ADMIN_EMAILS || "").split(",")[0]?.trim();
  return process.env.FEEDBACK_TO_EMAIL?.trim() || admin || "pearcrowapp@gmail.com";
}

const TO = ownerEmail;
const FROM = () => process.env.FEEDBACK_FROM_EMAIL?.trim() || "Pearcrow Feedback <feedback@pearcrow.com>";

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export { escapeHtml };

/** Envia um e-mail pelo Resend. Sem RESEND_API_KEY, não envia e devolve false. Nunca lança. */
export async function sendEmail({
  from,
  to,
  subject,
  text,
  html,
  replyTo,
  headers,
  tags,
  idempotencyKey,
}: {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string | null;
  /** cabeçalhos extras do e-mail (ex.: List-Unsubscribe) */
  headers?: Record<string, string>;
  /** etiquetas do Resend, para filtrar os envios no painel */
  tags?: { name: string; value: string }[];
  /** o Resend ignora um segundo envio com a mesma chave por 24 horas */
  idempotencyKey?: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json", ...(idempotencyKey ? { "idempotency-key": idempotencyKey } : {}) },
      body: JSON.stringify({ from, to: [to], ...(replyTo ? { reply_to: replyTo } : {}), subject, text, html, ...(headers ? { headers } : {}), ...(tags?.length ? { tags } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.error("email failed", response.status, await response.text().catch(() => ""));
    return response.ok;
  } catch (error) {
    console.error("email failed", error);
    return false;
  }
}

export async function emailOwner({ subject, fields, body, replyTo }: { subject: string; fields: [string, string][]; body?: string | null; replyTo?: string | null }): Promise<boolean> {
  const text = `${fields.map(([k, v]) => `${k}: ${v}`).join("\n")}${body ? `\n\n${body}` : ""}`;
  const html =
    `<table cellpadding="4">${fields.map(([k, v]) => `<tr><td><strong>${escapeHtml(k)}</strong></td><td>${escapeHtml(v)}</td></tr>`).join("")}</table>` +
    (body ? `<p style="white-space:pre-wrap">${escapeHtml(body)}</p>` : "");
  return sendEmail({ from: FROM(), to: TO(), subject, text, html, replyTo });
}
