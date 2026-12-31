import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAll } from "@/lib/agency/data";

/** Calls from the signed-in app to our own API, and the data export. */

export interface ApiResult {
  url?: string;
  error: { message: string; code?: string } | null;
}

export async function callApi(db: SupabaseClient, path: string, method: "POST" | "DELETE" = "POST", body?: unknown): Promise<ApiResult> {
  const { data } = await db.auth.getSession();
  const response = await fetch(path, {
    method,
    headers: { authorization: `Bearer ${data.session?.access_token ?? ""}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  const json = (await response?.json().catch(() => null)) as ApiResult | null;
  if (response?.ok) return { url: json?.url, error: null };
  return { error: json?.error ?? { message: "We couldn't reach the server. Check your connection and try again." } };
}

/** Opens a Stripe page (checkout or billing) that our API prepared. */
export async function openStripe(db: SupabaseClient, path: "/api/billing/checkout" | "/api/billing/portal", body?: unknown): Promise<ApiResult> {
  const result = await callApi(db, path, "POST", body);
  if (result.url) window.location.assign(result.url);
  return result;
}

const TABLES = ["agencies", "clients", "team_members", "projects", "retainer_terms", "time_entries", "revenue_entries", "costs"];

/** Everything the account has, as one JSON file. Works without a plan too. */
export async function exportData(db: SupabaseClient): Promise<{ error: { message: string } | null }> {
  try {
    const rows = await Promise.all(TABLES.map((t) => fetchAll<Record<string, unknown>>((a, b) => db.from(t).select("*").order("id").range(a, b))));
    const file = new Blob([JSON.stringify(Object.fromEntries(TABLES.map((t, i) => [t, rows[i]])), null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "pearcrow-data.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    return { error: null };
  } catch (error) {
    return { error: { message: error instanceof Error ? error.message : "The export failed. Please try again." } };
  }
}
