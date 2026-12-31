/** Calendar days as "YYYY-MM-DD" text, with no time zone surprises: all arithmetic is done in UTC. */

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (day: string) => new Date(`${day}T00:00:00Z`);

/** Today on the user's own calendar. */
export function localToday(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
export function addDays(day: string, days: number): string {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}
/** Whole days from a to b (0 on the same day). */
export function daysBetween(a: string, b: string): number {
  return Math.round((utc(b).getTime() - utc(a).getTime()) / 86_400_000);
}
export function monthStart(day: string, offset = 0): string {
  const d = utc(day);
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1)));
}
export function monthEnd(day: string, offset = 0): string {
  return addDays(monthStart(day, offset + 1), -1);
}
export function formatDay(day: string): string {
  return utc(day).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
/** "2026-03" → "Mar" or "March 2026". */
export function formatMonth(month: string, style: "short" | "long" = "short"): string {
  return utc(`${month}-01`).toLocaleDateString("en-US", style === "short" ? { month: "short", timeZone: "UTC" } : { month: "long", year: "numeric", timeZone: "UTC" });
}

export const PERIODS = [
  { value: "30d", label: "Last 30 days" },
  { value: "this_month", label: "This month to date" },
  { value: "last_month", label: "Last month" },
  { value: "90d", label: "Last 90 days" },
  { value: "ytd", label: "Year to date" },
  { value: "12m", label: "Last 12 months" },
] as const;
export type PeriodKey = (typeof PERIODS)[number]["value"];
export interface Range {
  from: string;
  to: string;
}

/** Periods never reach past today: revenue and costs only count once the day has come. */
export function periodRange(key: PeriodKey, today: string): Range {
  switch (key) {
    case "this_month":
      return { from: monthStart(today), to: today };
    case "last_month":
      return { from: monthStart(today, -1), to: monthEnd(today, -1) };
    case "90d":
      return { from: addDays(today, -89), to: today };
    case "ytd":
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
    case "12m":
      return { from: monthStart(today, -11), to: today };
    default:
      return { from: addDays(today, -29), to: today };
  }
}
