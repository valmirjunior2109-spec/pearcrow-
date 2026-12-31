"use client";

import Link from "next/link";
import { useAgency } from "../AgencyProvider";
import { Card, Empty, Loading, PageHeader } from "../kit";
import { AlertList } from "./shared";

export function Alerts() {
  const { alerts, agency } = useAgency();
  const groups = [
    { title: "Fix now", items: alerts?.filter((a) => a.severity === "critical") ?? [] },
    { title: "Keep an eye on", items: alerts?.filter((a) => a.severity === "warning") ?? [] },
    { title: "Good to know", items: alerts?.filter((a) => a.severity === "info") ?? [] },
  ];
  return (
    <>
      <PageHeader
        title="Alerts"
        description={
          <>
            Margins under {agency.alert_margin}% in the last 30 days, hours over what the fee covers, and renewals coming up. Change the limits in <Link href="/app/settings">Settings</Link>.
          </>
        }
      />
      {!alerts ? (
        <Loading />
      ) : alerts.length ? (
        groups
          .filter((g) => g.items.length)
          .map((g) => (
            <Card key={g.title} title={`${g.title} (${g.items.length})`} flush>
              <AlertList alerts={g.items} />
            </Card>
          ))
      ) : (
        <Card flush>
          <Empty title="Nothing to flag">Alerts clear themselves as soon as the numbers recover.</Empty>
        </Card>
      )}
    </>
  );
}
