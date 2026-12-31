"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function Unsubscribe() {
  const params = useSearchParams();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  async function stop() {
    setState("busy");
    const query = new URLSearchParams({ a: params.get("a") ?? "", s: params.get("s") ?? "" });
    const response = await fetch(`/api/digest/unsubscribe?${query}`, { method: "POST" }).catch(() => null);
    setState(response?.ok ? "done" : "error");
  }
  if (state === "done")
    return (
      <p role="status" className="mt-4 text-lg">
        Done. You won&apos;t get it anymore. Alerts are still in the app, and you can turn the email back on in Settings.
      </p>
    );
  return (
    <>
      <p className="mt-4 text-lg">You&apos;ll still see every alert inside the app.</p>
      <Button className="mt-6" disabled={state === "busy"} onClick={() => void stop()}>
        Stop the email
      </Button>
      {state === "error" && (
        <p role="alert" className="mt-4 font-semibold text-critical">
          This link isn&apos;t valid or something failed. You can also turn the email off in the app, under Settings.
        </p>
      )}
    </>
  );
}
