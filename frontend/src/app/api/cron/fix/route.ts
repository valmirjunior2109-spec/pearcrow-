import { cronAuthorized } from "@/lib/server/cron";
import { activeFixJobs, advanceFix } from "@/lib/server/fix";

export const runtime = "nodejs";

/**
 * O agendamento das correções: anda cada pedido em andamento (agente → PR → checks → merge) mesmo com a página
 * /fix/<id> fechada. A página, aberta, também anda o pedido a cada poucos segundos.
 */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return new Response("Unauthorized", { status: 401 });
  const jobs = await activeFixJobs();
  let advanced = 0;
  for (const job of jobs) {
    try {
      const next = await advanceFix(job);
      if (next.status !== job.status) advanced++;
    } catch (error) {
      console.error("cron fix advance failed", job.id, error);
    }
  }
  return Response.json({ jobs: jobs.length, advanced });
}
