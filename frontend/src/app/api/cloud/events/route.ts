import { after } from "next/server";
import { ingest, parseBatch, sendCloudAlerts } from "@/lib/server/cloud";
import { clientIp } from "@/lib/server/request";

export const runtime = "nodejs";

const MAX_BODY = 48_000;
/** Sempre 204, também para uma chave errada: quem recebe isto é o navegador de um visitante, que não pode fazer nada. */
const done = () => new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "cache-control": "no-store" } });

/** Lotes por IP e por minuto, na memória da instância: freia uma aba em loop ou um script. */
const hits = new Map<string, { at: number; n: number }>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const hit = hits.get(ip);
  if (!hit || now - hit.at > 60_000) {
    hits.set(ip, { at: now, n: 1 });
    return false;
  }
  return ++hit.n > 60;
}

/** POST do script com data-key (sendBeacon, texto simples): as falhas de um visitante, já sem dados sensíveis. */
export async function POST(request: Request) {
  const ip = clientIp(request);
  if (Number(request.headers.get("content-length")) > MAX_BODY || tooMany(ip)) return done();
  const raw = await request.text();
  const batch = raw.length <= MAX_BODY ? parseBatch(raw) : null;
  if (!batch) return done();
  try {
    const appId = await ingest(batch, ip, request.headers.get("user-agent") ?? "");
    if (appId) after(() => sendCloudAlerts(appId).catch((error) => console.error("cloud alert failed", error)));
  } catch (error) {
    console.error("cloud ingest failed", error);
  }
  return done();
}
