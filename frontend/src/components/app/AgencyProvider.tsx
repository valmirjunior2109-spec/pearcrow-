"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { buildAlerts, buildReport, lifetimeStart, moneyFormatter, type Alert, type Report } from "@/lib/agency/calc";
import { addDays, localToday, monthStart, periodRange, type PeriodKey, type Range } from "@/lib/agency/dates";
import { fetchAll, fetchFinancials, friendlyError } from "@/lib/agency/data";
import type { Agency, Client, Financials, Project, RetainerTerms, TeamMember } from "@/lib/agency/types";
import { callApi } from "@/lib/account-client";
import { hasAccess, isStale, type Subscription } from "@/lib/billing";
import { getSupabase } from "@/lib/supabase-browser";
import { Button } from "@/components/ui/Button";
import { Onboarding } from "./Onboarding";
import { Paywall } from "./Paywall";

/**
 * The signed-in state of the app: the session, the agency and its (small) lists. Every page reads from here;
 * after any change, `refresh()` reloads the lists and makes every open figure recalculate.
 */

interface AgencyContext {
  db: SupabaseClient;
  session: Session;
  subscription: Subscription;
  agency: Agency;
  clients: Client[];
  projects: Project[];
  terms: RetainerTerms[];
  members: TeamMember[];
  alerts: Alert[] | null;
  today: string;
  /** goes up on every refresh: figures depend on it */
  version: number;
  refresh: () => Promise<void>;
  money: (n: number) => string;
  money2: (n: number) => string;
  clientName: (id: string) => string;
  projectLabel: (id: string) => string;
}

const Context = createContext<AgencyContext | null>(null);

export function useAgency(): AgencyContext {
  const value = useContext(Context);
  if (!value) throw new Error("useAgency outside AgencyProvider");
  return value;
}

interface Data {
  agency: Agency;
  clients: Client[];
  projects: Project[];
  terms: RetainerTerms[];
  members: TeamMember[];
}

/** The plan. Asks Stripe first on the way back from its pages and when a renewal should have arrived by now. */
async function loadPlan(db: SupabaseClient): Promise<Subscription | null> {
  const read = async () => {
    const { data, error } = await db.from("agency_subscriptions").select("status, trial_end, current_period_end, cancel_at, stripe_subscription_id").maybeSingle();
    if (error) throw new Error(error.message);
    return data as Subscription | null;
  };
  const params = new URLSearchParams(window.location.search);
  const returned = params.has("checkout") || params.has("billing");
  const plan = await read();
  if (!returned && !isStale(plan)) return plan;
  const { error } = await callApi(db, "/api/billing/sync");
  if (returned && error) throw new Error(error.message);
  if (returned) window.history.replaceState(null, "", window.location.pathname);
  return read();
}

async function loadData(db: SupabaseClient): Promise<Data | null> {
  const { data: agency, error } = await db.from("agencies").select("*").maybeSingle();
  if (error) throw new Error(error.message);
  if (!agency) return null;
  const [clients, projects, terms, members] = await Promise.all([
    fetchAll<Client>((a, b) => db.from("clients").select("*").order("name").order("id").range(a, b)),
    fetchAll<Project>((a, b) => db.from("projects").select("*").order("name").order("id").range(a, b)),
    fetchAll<RetainerTerms>((a, b) => db.from("retainer_terms").select("*").order("effective_from").order("id").range(a, b)),
    fetchAll<TeamMember>((a, b) => db.from("team_members").select("*").order("name").order("id").range(a, b)),
  ]);
  return { agency: agency as Agency, clients, projects, terms, members };
}

async function loadAlerts(db: SupabaseClient, data: Data, today: string): Promise<Alert[]> {
  const id = data.agency.id;
  const [recent, month, lifetime] = await Promise.all([
    fetchFinancials(db, id, { from: addDays(today, -29), to: today }),
    fetchFinancials(db, id, { from: monthStart(today), to: today }),
    fetchFinancials(db, id, { from: lifetimeStart(data.projects, today), to: today }),
  ]);
  return buildAlerts({ ...data, today, recent, month, lifetime });
}

function Notice({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-lg px-4 py-24 text-center">{children}</div>;
}

export function AgencyProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [db, setDb] = useState<SupabaseClient | null | undefined>(undefined);
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [data, setData] = useState<Data | null | undefined>(undefined);
  const [plan, setPlan] = useState<Subscription | null | undefined>(undefined);
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [today, setToday] = useState(localToday);

  useEffect(() => {
    let live = true;
    let stop = () => {};
    void (async () => {
      const client = await getSupabase();
      if (!live) return;
      setDb(client);
      if (!client) return;
      const { data: current } = await client.auth.getSession();
      if (!live) return;
      setSession(current.session);
      const { data: listener } = client.auth.onAuthStateChange((_event, next) => setSession(next));
      stop = () => listener.subscription.unsubscribe();
    })();
    return () => {
      live = false;
      stop();
    };
  }, []);

  const userId = session?.user.id;
  const refresh = useCallback(async () => {
    if (!db || !userId) return;
    const day = localToday();
    try {
      const nextPlan = await loadPlan(db);
      setPlan(nextPlan);
      if (!hasAccess(nextPlan)) return setError(null);
      const next = await loadData(db);
      setToday(day);
      setData(next);
      setError(null);
      setVersion((v) => v + 1);
      setAlerts(next ? await loadAlerts(db, next, day) : null);
    } catch (reason) {
      setError(friendlyError(reason as Error));
    }
  }, [db, userId]);

  useEffect(() => {
    if (session === null) router.replace("/login");
  }, [session, router]);
  useEffect(() => {
    const timer = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  const value = useMemo<AgencyContext | null>(() => {
    if (!db || !session || !data || !plan) return null;
    const clientNames = new Map(data.clients.map((c) => [c.id, c.name]));
    const projectById = new Map(data.projects.map((p) => [p.id, p]));
    const clientName = (id: string) => clientNames.get(id) ?? "Unknown client";
    return {
      db,
      session,
      subscription: plan,
      ...data,
      alerts,
      today,
      version,
      refresh,
      money: moneyFormatter(data.agency.currency),
      money2: moneyFormatter(data.agency.currency, 2),
      clientName,
      projectLabel: (id) => {
        const project = projectById.get(id);
        return project ? `${clientName(project.client_id)} · ${project.name}` : "Unknown project";
      },
    };
  }, [db, session, plan, data, alerts, today, version, refresh]);

  if (db === null) return <Notice>The app isn&apos;t configured in this environment yet. Please try again later.</Notice>;
  if (error && !value)
    return (
      <Notice>
        <p role="alert" className="font-semibold">
          {error}
        </p>
        <Button className="mt-5" onClick={() => void refresh()}>
          Try again
        </Button>
      </Notice>
    );
  if (db && session && plan !== undefined && !hasAccess(plan)) return <Paywall db={db} subscription={plan} />;
  if (db && session && data === null) return <Onboarding db={db} onDone={refresh} />;
  if (!value)
    return (
      <Notice>
        <p role="status" className="text-muted">
          Loading your numbers…
        </p>
      </Notice>
    );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** The report for a range (null while loading). Recalculates after every refresh. */
export function useReport(range: Range): { report: Report | null; error: string | null } {
  const { db, agency, clients, projects, version } = useAgency();
  const [state, setState] = useState<{ key: string; financials: Financials } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { from, to } = range;
  const key = `${from}:${to}`;
  useEffect(() => {
    let live = true;
    fetchFinancials(db, agency.id, { from, to })
      .then((financials) => {
        if (!live) return;
        setState({ key: `${from}:${to}`, financials });
        setError(null);
      })
      .catch((reason: Error) => live && setError(friendlyError(reason)));
    return () => {
      live = false;
    };
  }, [db, agency.id, from, to, version]);
  const report = useMemo(() => (state?.key === key ? buildReport({ agency, clients, projects, financials: state.financials }) : null), [state, key, agency, clients, projects]);
  return { report, error };
}

/** The chosen period, remembered while the person moves between pages. */
const PERIOD_KEY = "pearcrow-period";
export function usePeriod(): { period: PeriodKey; setPeriod: (p: PeriodKey) => void; range: Range } {
  const { today } = useAgency();
  const [period, set] = useState<PeriodKey>(() => {
    try {
      return (sessionStorage.getItem(PERIOD_KEY) as PeriodKey | null) ?? "30d";
    } catch {
      return "30d";
    }
  });
  const range = useMemo(() => periodRange(period, today), [period, today]);
  return {
    period,
    range,
    setPeriod: (next) => {
      set(next);
      try {
        sessionStorage.setItem(PERIOD_KEY, next);
      } catch {
        // private browsing: only lasts on this page
      }
    },
  };
}
