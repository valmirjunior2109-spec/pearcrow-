import { adminFromRequest } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { errorJson, json } from "@/lib/server/request";

export const runtime = "nodejs";

/** GET → counts of accounts and use, never anyone's figures, plus the product feedback. Only the emails in ADMIN_EMAIL. */
export async function GET(request: Request) {
  if (!(await adminFromRequest(request).catch(() => null))) return errorJson("Not allowed.", 403, "FORBIDDEN");
  const week = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const count = async (table: string, since?: string) => {
    let query = db().from(table).select("*", { count: "exact", head: true });
    if (since) query = query.gte("created_at", since);
    const { count: total, error } = await query;
    if (error) throw new Error(`${table}: ${error.message || "not available"}`);
    return total ?? 0;
  };
  try {
    const [accounts, agencies, newAgencies, clients, projects, entries, feedback] = await Promise.all([
      count("profiles"),
      count("agencies"),
      count("agencies", week),
      count("clients"),
      count("projects"),
      count("time_entries", week),
      db().from("product_feedback").select("id, category, rating, severity, message, context, area, screen, created_at").order("created_at", { ascending: false }).limit(500),
    ]);
    if (feedback.error) throw new Error(feedback.error.message);
    return json({
      counts: { Accounts: accounts, Agencies: agencies, "New agencies, 7 days": newAgencies, Clients: clients, Projects: projects, "Hours entries, 7 days": entries },
      feedback: feedback.data ?? [],
    });
  } catch (error) {
    return errorJson(`Couldn't read the database. Have all the migrations in supabase/migrations run? (${error instanceof Error ? error.message : "unknown"})`, 500, "DB_ERROR");
  }
}
