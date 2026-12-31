import { adminFromRequest } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";

/** GET → o feedback do produto (public.product_feedback), do mais novo ao mais antigo. Só o dono. */
export async function GET(request: Request) {
  const admin = await adminFromRequest(request);
  if (!admin) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const { data, error } = await db()
    .from("product_feedback")
    .select("id, category, rating, severity, message, context, area, screen, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    const missing = /product_feedback|does not exist|schema cache/i.test(error.message);
    return errorJson(missing ? "The product feedback table isn't in the database yet. Run supabase/migrations/20261222000000_product_feedback.sql in the Supabase SQL Editor." : error.message, 500, "DB_ERROR");
  }
  return json({ feedback: data ?? [] });
}
