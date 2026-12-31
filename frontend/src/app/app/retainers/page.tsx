import type { Metadata } from "next";
import { Retainers } from "@/components/app/pages/Retainers";

export const metadata: Metadata = { title: "Retainers" };

export default function Page() {
  return <Retainers />;
}
