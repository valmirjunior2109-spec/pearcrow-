import type { Metadata } from "next";
import { Alerts } from "@/components/app/pages/Alerts";

export const metadata: Metadata = { title: "Alerts" };

export default function Page() {
  return <Alerts />;
}
