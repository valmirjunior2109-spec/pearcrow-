import type { Metadata } from "next";
import { Costs } from "@/components/app/pages/Costs";

export const metadata: Metadata = { title: "Costs" };

export default function Page() {
  return <Costs />;
}
