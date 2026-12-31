"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CATEGORY_LABELS, type Cost, type CostCategory } from "@/lib/agency/types";
import { useAgency, usePeriod, useReport } from "../AgencyProvider";
import { CostForm } from "../forms";
import { Card, Empty, ErrorNote, FIELD, Loading, PageHeader, PeriodSelect, Stat } from "../kit";
import { CostTable, useCosts } from "./CostTable";

export function Costs() {
  const { today, money } = useAgency();
  const { period, setPeriod, range } = usePeriod();
  const { report, error } = useReport(range);
  const { costs, error: costsError } = useCosts();
  const [adding, setAdding] = useState(false);
  const [scope, setScope] = useState<"all" | "client" | "overhead">("all");
  const [category, setCategory] = useState<CostCategory | "all">("all");
  const running = (c: Cost) => c.recurrence === "monthly" && c.incurred_on <= today && (!c.ends_on || c.ends_on >= today);
  const monthly = costs?.filter(running).reduce((s, c) => s + c.amount, 0) ?? 0;
  const shown = costs?.filter((c) => (scope === "all" || (scope === "overhead") === (!c.project_id && !c.client_id)) && (category === "all" || c.category === category));

  return (
    <>
      <PageHeader title="Costs" description="Everything you pay besides the hours of your team, which count from Time.">
        <PeriodSelect value={period} onChange={setPeriod} />
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" className="h-4 w-4" /> Add cost
        </Button>
      </PageHeader>
      <ErrorNote>{error ?? costsError}</ErrorNote>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Labor" value={report ? money(report.gross.labor) : "…"} note="From logged hours" />
        <Stat label="Client and project costs" value={report ? money(report.gross.direct) : "…"} />
        <Stat label="Overhead" value={report ? money(report.overhead) : "…"} />
        <Stat label="Recurring today" value={costs ? `${money(monthly)}/mo` : "…"} note="Monthly costs still running" />
      </div>
      <div className="flex flex-wrap gap-2">
        <select aria-label="What the cost is for" value={scope} onChange={(event) => setScope(event.target.value as typeof scope)} className={`${FIELD} !w-auto`}>
          <option value="all">All costs</option>
          <option value="client">Clients and projects</option>
          <option value="overhead">Overhead</option>
        </select>
        <select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value as typeof category)} className={`${FIELD} !w-auto`}>
          <option value="all">All categories</option>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <Card title="All recorded costs" flush>
        {!shown ? (
          !costsError && <Loading />
        ) : shown.length ? (
          <CostTable costs={shown} showScope />
        ) : costs?.length ? (
          <Empty title="No costs match these filters" />
        ) : (
          <Empty title="No costs yet" action={<Button onClick={() => setAdding(true)}>Add cost</Button>}>
            Start with what hides in the margin: freelancers, tools bought for one client, ad spend you front.
          </Empty>
        )}
      </Card>
      {adding && <CostForm onClose={() => setAdding(false)} />}
    </>
  );
}
