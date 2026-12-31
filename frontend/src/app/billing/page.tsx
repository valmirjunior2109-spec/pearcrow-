import type { Metadata } from "next";
import { BillingForm } from "@/components/billing/BillingForm";

export const metadata: Metadata = {
  title: "Manage your subscription",
  robots: { index: false, follow: false },
};

export default function BillingEn() {
  return <BillingForm locale="en" />;
}
