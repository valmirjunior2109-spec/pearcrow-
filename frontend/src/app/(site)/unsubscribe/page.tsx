import type { Metadata } from "next";
import { Suspense } from "react";
import { Unsubscribe } from "@/components/site/Unsubscribe";

export const metadata: Metadata = { title: "Weekly email", robots: { index: false } };

export default function Page() {
  return (
    <div className="container-page max-w-xl py-20">
      <h1 className="text-3xl font-bold">Stop the weekly email?</h1>
      <Suspense>
        <Unsubscribe />
      </Suspense>
    </div>
  );
}
