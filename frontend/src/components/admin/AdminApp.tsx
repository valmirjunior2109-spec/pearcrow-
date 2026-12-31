"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { ErrorNote, Stat } from "@/components/app/kit";
import { Button, buttonClasses } from "@/components/ui/Button";
import { downloadCsv } from "@/lib/csv";
import { FEEDBACK_AREAS, FEEDBACK_CATEGORIES, FEEDBACK_SEVERITIES } from "@/lib/product-feedback";
import { getSupabase } from "@/lib/supabase-browser";

/** The owner's page: how many agencies use the product and what the Feedback button brought in. The server checks ADMIN_EMAIL. */

interface FeedbackItem {
  id: string;
  category: string;
  rating: number | null;
  severity: string | null;
  message: string | null;
  context: string | null;
  area: string;
  screen: string | null;
  created_at: string;
}
interface Overview {
  counts: Record<string, number>;
  feedback: FeedbackItem[];
}

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
const labelOf = (options: readonly { value: string; label: string }[], value: string) => options.find((o) => o.value === value)?.label ?? value;

export function AdminApp() {
  const [db, setDb] = useState<SupabaseClient | null>(null);
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const client = await getSupabase();
      setDb(client);
      setSession(client ? (await client.auth.getSession()).data.session : null);
    })();
  }, []);

  const load = useCallback(async () => {
    if (!db) return;
    const { data: current } = await db.auth.getSession();
    const response = await fetch("/api/admin/overview", { headers: { authorization: `Bearer ${current.session?.access_token ?? ""}` }, cache: "no-store" }).catch(() => null);
    const body = (await response?.json().catch(() => null)) as (Overview & { error?: { message?: string } }) | null;
    if (!response?.ok || !body) return setError(response?.status === 403 ? "This account can't open the admin page." : (body?.error?.message ?? "Couldn't load the page. Please try again."));
    setError(null);
    setData(body);
  }, [db]);
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [session, load]);

  if (session === undefined) return <p className="mt-6">Loading…</p>;
  if (!session)
    return (
      <Link href="/login" className={buttonClasses("primary", "md", "mt-6")}>
        Sign in
      </Link>
    );
  return (
    <div className="mt-6 space-y-8">
      <ErrorNote>{error}</ErrorNote>
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {Object.entries(data.counts).map(([label, value]) => (
              <Stat key={label} label={label} value={value.toLocaleString("en-US")} />
            ))}
          </div>
          <section aria-labelledby="feedback-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="feedback-heading" className="text-xl font-semibold">
                Product feedback ({data.feedback.length})
              </h2>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={!data.feedback.length} onClick={() => downloadCsv("pearcrow-product-feedback.csv", data.feedback as unknown as Record<string, unknown>[])}>
                  Export CSV
                </Button>
                <Button variant="ghost" onClick={() => void load()}>
                  Refresh
                </Button>
              </div>
            </div>
            <ul className="mt-4 grid gap-3">
              {data.feedback.map((item) => (
                <li key={item.id} className="rounded-lg border border-line bg-card p-4">
                  <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                    <strong className="font-semibold">{labelOf(FEEDBACK_CATEGORIES, item.category)}</strong>
                    {item.rating && <span>{item.rating} of 5</span>}
                    {item.severity && <span>{labelOf(FEEDBACK_SEVERITIES, item.severity)} severity</span>}
                    <span className="text-muted">
                      {FEEDBACK_AREAS[item.area as keyof typeof FEEDBACK_AREAS] ?? item.area}
                      {item.screen ? `, ${item.screen}` : ""}, {when(item.created_at)}
                    </span>
                  </p>
                  {item.message && <p className="mt-3 whitespace-pre-wrap break-words">{item.message}</p>}
                  {item.context && <p className="mt-3 whitespace-pre-wrap break-words border-t border-line pt-3 text-muted">{item.context}</p>}
                </li>
              ))}
              {!data.feedback.length && <li className="text-muted">No feedback yet.</li>}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
