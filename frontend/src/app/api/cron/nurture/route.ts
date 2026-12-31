import { cronAuthorized } from "@/lib/server/cron";
import { runNurture } from "@/lib/server/nurture";
import { errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";
export const maxDuration = 300;

/** Inscrições olhadas por execução: o agendamento é diário, e o resto fica para o dia seguinte. */
const MAX_PER_RUN = Number(process.env.NURTURE_MAX_PER_RUN) || 400;

/**
 * GET (o agendamento diário da Vercel, vercel.json → crons) → o relatório da execução.
 * Envia os e-mails da sequência da lista de espera que venceram (src/lib/server/nurture.ts). Sem NURTURE_ENABLED=1,
 * não envia nada: só responde quantos sairiam ("wouldSend"), para conferir antes de ligar.
 */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return errorJson("Not allowed.", 401, "UNAUTHORIZED");
  try {
    // para antes do limite da função, com folga para responder
    const report = await runNurture(MAX_PER_RUN, (maxDuration - 30) * 1000);
    console.log("nurture run", JSON.stringify(report));
    return json(report);
  } catch (error) {
    console.error("nurture cron failed (has supabase/migrations/20261206000000_email_nurture.sql run?)", error);
    return errorJson("Nurture cron failed.", 500, "NURTURE_ERROR");
  }
}
