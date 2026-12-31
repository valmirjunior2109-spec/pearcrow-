import type { Metadata } from "next";
import { Suspense } from "react";
import { Time } from "@/components/app/pages/Time";

export const metadata: Metadata = { title: "Time" };

export default function Page() {
  return (
    <Suspense>
      <Time />
    </Suspense>
  );
}
