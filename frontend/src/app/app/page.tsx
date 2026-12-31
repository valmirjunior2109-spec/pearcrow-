import type { Metadata } from "next";
import { Dashboard } from "@/components/app/pages/Dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <Dashboard />;
}
