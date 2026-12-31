import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, monthStart } from "./dates";

/** Ends the name of every made-up client. The weekly email skips them. */
export const SAMPLE_SUFFIX = " (sample)";

/**
 * A made-up agency with the usual profit leaks: the biggest client over-serviced, a fixed-fee project over budget and a
 * small retainer that quietly makes the most money. Goes through the same tables and rules as real data.
 */
export async function loadSampleData(db: SupabaseClient, agencyId: string, today: string): Promise<{ error: { message: string } | null }> {
  const id = () => crypto.randomUUID();
  const agency_id = agencyId;
  const start = monthStart(today, -5);
  const [northwind, lumen, harbor, fable] = [id(), id(), id(), id()];
  const [maya, tom, ines, raj] = [id(), id(), id(), id()];
  const [ppc, seo, social, site, advisory] = [id(), id(), id(), id(), id()];
  const siteStart = addDays(today, -45);

  const steps: [string, Record<string, unknown>[]][] = [
    [
      "clients",
      [
        { id: northwind, agency_id, name: `Northwind Outdoors${SAMPLE_SUFFIX}`, contact_name: "Alex Reed" },
        { id: lumen, agency_id, name: `Lumen Dental${SAMPLE_SUFFIX}`, contact_name: "Sam Ortiz" },
        { id: harbor, agency_id, name: `Harbor & Co${SAMPLE_SUFFIX}`, contact_name: "Jo Kim" },
        { id: fable, agency_id, name: `Fable Books${SAMPLE_SUFFIX}`, contact_name: "Robin Shah" },
      ],
    ],
    [
      "team_members",
      [
        { id: maya, agency_id, name: "Maya", role: "Strategist", hourly_cost: 62 },
        { id: tom, agency_id, name: "Tom", role: "Designer", hourly_cost: 48 },
        { id: ines, agency_id, name: "Ines", role: "Media buyer", hourly_cost: 45 },
        { id: raj, agency_id, name: "Raj", role: "Developer", hourly_cost: 55 },
      ],
    ],
    [
      "projects",
      [
        { id: ppc, agency_id, client_id: northwind, name: "Paid media retainer", billing_type: "retainer", start_date: start, renewal_date: addDays(today, 21) },
        { id: seo, agency_id, client_id: lumen, name: "SEO retainer", billing_type: "retainer", start_date: start, renewal_date: addDays(today, 120) },
        { id: social, agency_id, client_id: harbor, name: "Social retainer", billing_type: "retainer", start_date: start },
        { id: site, agency_id, client_id: harbor, name: "Website redesign", billing_type: "fixed", fixed_fee: 14000, budget_hours: 160, start_date: siteStart, end_date: addDays(today, 15) },
        { id: advisory, agency_id, client_id: fable, name: "Growth advisory", billing_type: "hourly", hourly_rate: 165, start_date: start },
      ].map((p) => ({ fixed_fee: null, hourly_rate: null, budget_hours: null, end_date: null, renewal_date: null, ...p })),
    ],
    [
      "retainer_terms",
      [
        { agency_id, project_id: ppc, effective_from: start, monthly_fee: 9500, included_hours: 110 },
        { agency_id, project_id: seo, effective_from: start, monthly_fee: 4800, included_hours: 40 },
        { agency_id, project_id: social, effective_from: start, monthly_fee: 3600, included_hours: 45 },
      ],
    ],
  ];

  // one entry per person, project and week, from the first month until today
  const weekly: [string, string, number, string][] = [
    [ppc, maya, 9, "Strategy and reporting"],
    [ppc, ines, 21, "Campaign management"],
    [ppc, tom, 11, "Ad creative"],
    [seo, maya, 4, "Content plan"],
    [seo, raj, 4, "Technical fixes"],
    [social, tom, 7, "Posts and stories"],
    [social, ines, 3.5, "Community and scheduling"],
    [advisory, maya, 5, "Advisory calls and research"],
  ];
  const siteWork: [string, string, number, string][] = [
    [site, tom, 13, "Page design"],
    [site, raj, 16, "Build"],
  ];
  const entries: Record<string, unknown>[] = [];
  let week = 0;
  for (let day = addDays(start, 2); day <= today; day = addDays(day, 7), week++) {
    const wobble = [0, 1, -0.5, 0.5][week % 4];
    for (const [project_id, member_id, hours, note] of [...weekly, ...(day >= siteStart ? siteWork : [])]) entries.push({ agency_id, project_id, member_id, worked_on: day, hours: hours + wobble, billable: true, note });
  }
  steps.push(["time_entries", entries]);
  const costs = [
    { project_id: ppc, description: "Freelance video editor", category: "contractor", amount: 1200, recurrence: "monthly", incurred_on: start },
    { client_id: lumen, description: "SEO platform seat", category: "software", amount: 199, recurrence: "monthly", incurred_on: start },
    { project_id: site, description: "Copywriter", category: "contractor", amount: 1800, incurred_on: addDays(today, -20) },
    { description: "Office rent", category: "office", amount: 2100, recurrence: "monthly", incurred_on: start },
    { description: "Project management and design tools", category: "software", amount: 640, recurrence: "monthly", incurred_on: start },
  ].map((c) => ({ agency_id, client_id: null, project_id: null, recurrence: "once", ...c }));
  steps.push(["costs", costs]);
  steps.push(["revenue_entries", [{ agency_id, project_id: seo, received_on: addDays(today, -12), amount: 600, description: "Extra landing page" }]]);

  for (const [table, rows] of steps) {
    const { error } = await db.from(table).insert(rows);
    if (error) return { error };
  }
  return { error: null };
}

/** Deletes every client, project, hour, cost and teammate of the agency. The agency and its settings stay. */
export async function clearWorkspace(db: SupabaseClient, agencyId: string): Promise<{ error: { message: string } | null }> {
  // clients first: their projects, hours and costs go with them, which frees the team members
  for (const table of ["clients", "costs", "team_members"]) {
    const { error } = await db.from(table).delete().eq("agency_id", agencyId);
    if (error) return { error };
  }
  return { error: null };
}
