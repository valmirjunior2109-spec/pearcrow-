import { SITE_URL, SUPPORT_EMAIL } from "@/lib/site";

/** /.well-known/security.txt (RFC 9116): onde reportar uma falha de segurança. Renovar Expires antes de vencer. */
export const dynamic = "force-static";

export function GET(): Response {
  const body = [
    `Contact: mailto:${SUPPORT_EMAIL}`,
    "Expires: 2027-12-21T00:00:00.000Z",
    `Policy: ${SITE_URL}/security`,
    "Preferred-Languages: en, pt",
    `Canonical: ${SITE_URL}/.well-known/security.txt`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
