/** The rows of the agency tables (supabase/migrations/20261231000000_agency_margin.sql), as the API returns them. */

export type BillingType = "retainer" | "fixed" | "hourly";
export type CostCategory = "contractor" | "software" | "advertising" | "travel" | "office" | "other";

export interface Agency {
  id: string;
  owner_id: string;
  name: string;
  currency: string;
  target_margin: number;
  alert_margin: number;
  weekly_email: boolean;
}
export interface Client {
  id: string;
  name: string;
  contact_name: string | null;
  contact_email: string | null;
  notes: string | null;
  archived: boolean;
}
export interface TeamMember {
  id: string;
  name: string;
  role: string | null;
  hourly_cost: number;
  active: boolean;
}
export interface Project {
  id: string;
  client_id: string;
  name: string;
  billing_type: BillingType;
  fixed_fee: number | null;
  hourly_rate: number | null;
  budget_hours: number | null;
  start_date: string;
  end_date: string | null;
  renewal_date: string | null;
  status: "active" | "completed";
}
export interface RetainerTerms {
  id: string;
  project_id: string;
  effective_from: string;
  monthly_fee: number;
  included_hours: number | null;
}
export interface TimeEntry {
  id: string;
  project_id: string;
  member_id: string;
  worked_on: string;
  hours: number;
  billable: boolean;
  note: string | null;
  cost_rate: number;
  bill_rate: number;
}
export interface RevenueEntry {
  id: string;
  project_id: string;
  received_on: string;
  amount: number;
  description: string;
}
export interface Cost {
  id: string;
  client_id: string | null;
  project_id: string | null;
  description: string;
  category: CostCategory;
  amount: number;
  recurrence: "once" | "monthly";
  incurred_on: string;
  ends_on: string | null;
}

/** What public.agency_financials returns for a period. */
export interface Financials {
  projects: { project_id: string; revenue: number; labor_cost: number; direct_cost: number; hours: number }[];
  client_costs: { client_id: string; amount: number }[];
  overhead: number;
}
/** One month of public.agency_months. */
export interface MonthTotals {
  month: string;
  revenue: number;
  delivery_cost: number;
  overhead: number;
}

export const BILLING_LABELS: Record<BillingType, string> = { retainer: "Retainer", fixed: "Fixed fee", hourly: "Hourly" };
export const CATEGORY_LABELS: Record<CostCategory, string> = {
  contractor: "Contractors & freelancers",
  software: "Software & tools",
  advertising: "Ad spend",
  travel: "Travel",
  office: "Office & admin",
  other: "Other",
};
export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "NZD", "CHF", "SEK", "NOK", "DKK", "PLN", "INR", "SGD", "AED", "ZAR", "MXN", "BRL"] as const;
