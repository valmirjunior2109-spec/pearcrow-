import type { Metadata } from "next";
import { BillingForm } from "@/components/billing/BillingForm";

export const metadata: Metadata = {
  title: "Gerencie sua assinatura",
  robots: { index: false, follow: false },
};

export default function BillingPt() {
  return <BillingForm locale="pt" />;
}
