import type { SupabaseClient } from "@supabase/supabase-js";
import type { Financials, MonthTotals } from "./types";
import type { Range } from "./dates";

/** Reads for the agency app. Every call runs with the user's session, so RLS decides what comes back. */

const PAGE = 1000;

/** All rows of a query, page by page: the API returns at most 1000 at a time and would cut longer lists short in silence. */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length < PAGE) return rows;
  }
}

export async function fetchFinancials(db: SupabaseClient, agencyId: string, range: Range): Promise<Financials> {
  const { data, error } = await db.rpc("agency_financials", { p_agency: agencyId, p_from: range.from, p_to: range.to });
  if (error) throw new Error(error.message);
  return data as Financials;
}

export async function fetchMonths(db: SupabaseClient, agencyId: string, today: string, months = 12): Promise<MonthTotals[]> {
  const { data, error } = await db.rpc("agency_months", { p_agency: agencyId, p_to: today, p_months: months });
  if (error) throw new Error(error.message);
  return data as MonthTotals[];
}

/** Database errors in words a person can act on. */
export function friendlyError(error: { message?: string; code?: string } | null | undefined): string {
  const message = error?.message ?? "";
  if (/time_entries_member_id/.test(message)) return "This person has hours logged, so they can't be deleted. Deactivate them instead: their past work keeps counting.";
  if (/retainer_terms_project_id_effective_from/.test(message)) return "There is already a fee starting on that date. Remove it first or choose another date.";
  if (/JWT|session|not authenticated/i.test(message)) return "Your session has expired. Please sign in again.";
  if (/failed to fetch|network|load failed/i.test(message)) return "We couldn't reach the server. Check your connection and try again.";
  if (/violates|invalid input|out of range|overflow/i.test(message)) return "Some of these values aren't valid. Please check the form and try again.";
  return message || "Something went wrong. Please try again.";
}
