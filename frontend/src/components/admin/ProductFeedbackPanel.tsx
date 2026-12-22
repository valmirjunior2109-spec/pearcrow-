"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { downloadCsv } from "@/lib/csv";
import { FEEDBACK_AREAS, FEEDBACK_CATEGORIES, FEEDBACK_SEVERITIES, type FeedbackArea } from "@/lib/product-feedback";

/** O feedback que chega pelo botão "Feedback" do produto. É anônimo: não há para quem responder. */

interface Item {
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

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
const labelOf = (options: readonly { value: string; label: string }[], value: string) => options.find((o) => o.value === value)?.label ?? value;

export function ProductFeedbackPanel({ token }: { token: string }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/product-feedback", { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
    const body = (await response.json().catch(() => ({}))) as { feedback?: Item[]; error?: { message?: string } };
    if (response.status === 403) return setHidden(true);
    if (!response.ok || !body.feedback) {
      setItems(null);
      return setError(body.error?.message ?? "Could not load the feedback.");
    }
    setError(null);
    setItems(body.feedback);
  }, [token]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  if (hidden) return null;
  const ratings = items?.flatMap((i) => (i.rating ? [i.rating] : [])) ?? [];

  return (
    <section aria-labelledby="product-feedback-heading" className="rounded-xl border border-line p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="product-feedback-heading" className="text-xl font-semibold">
          Product feedback{items ? ` (${items.length})` : ""}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => items && downloadCsv("pearcrow-product-feedback.csv", items as unknown as Record<string, unknown>[])} disabled={!items?.length}>
            Export CSV
          </Button>
          <Button variant="ghost" onClick={() => void load()}>
            Refresh
          </Button>
        </div>
      </div>
      <p className="mt-1 text-muted">
        Anonymous, from the Feedback button on every page.{ratings.length ? ` Average rating: ${(ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)} of 5 (${ratings.length}).` : ""}
      </p>
      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-critical bg-critical-soft p-4 font-semibold text-critical">
          {error}
        </p>
      )}
      {items && (
        <ul className="mt-5 grid gap-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-lg border border-line bg-card p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="rounded-sm border border-action px-2 py-0.5 font-semibold">{labelOf(FEEDBACK_CATEGORIES, item.category)}</span>
                {item.rating && <span className="font-semibold">{item.rating} of 5</span>}
                {item.severity && <span className="font-semibold">{labelOf(FEEDBACK_SEVERITIES, item.severity)} severity</span>}
                <span className="text-muted">
                  {FEEDBACK_AREAS[item.area as FeedbackArea] ?? item.area}
                  {item.screen ? `, ${item.screen}` : ""}
                </span>
                <span className="text-muted">{when(item.created_at)}</span>
              </div>
              {item.message && <p className="mt-3 whitespace-pre-wrap break-words">{item.message}</p>}
              {item.context && <p className="mt-3 whitespace-pre-wrap break-words border-t border-line pt-3 text-muted">{item.context}</p>}
            </li>
          ))}
          {!items.length && <li className="text-muted">No feedback yet.</li>}
        </ul>
      )}
    </section>
  );
}
