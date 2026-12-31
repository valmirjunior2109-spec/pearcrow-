import { cloudDaily } from "@/lib/server/cloud";
import { cronAuthorized } from "@/lib/server/cron";
import { errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";
export const maxDuration = 60;

/** GET (uma vez por dia, vercel.json → crons): apaga o que venceu e manda os alertas que ficaram esperando. */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return errorJson("Not allowed.", 401, "UNAUTHORIZED");
  try {
    return json(await cloudDaily());
  } catch (error) {
    console.error("cloud cron failed", error);
    return errorJson("Cloud cron failed.", 500, "CLOUD_ERROR");
  }
}
