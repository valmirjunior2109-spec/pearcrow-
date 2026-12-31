"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { PixelIcon } from "@/components/ui/Pixel";
import { sendFunnelEvent } from "@/lib/funnel";

/**
 * "Quero o Pro": o Pro ainda não existe, então o botão não cobra nem abre pagamento, só conta o interesse
 * (cta_click "pro_interest_<onde>", no painel do admin em Clicks). O texto diz isso a quem clica.
 */
export function ProInterest({ place, label, done, note, doneNote }: { place: "home" | "report"; label: string; done: string; note: string; doneNote: string }) {
  const [clicked, setClicked] = useState(false);
  return (
    <div>
      {clicked ? (
        <p className="flex min-h-12 items-center gap-2 text-lg font-semibold">
          <PixelIcon name="pass" size={16} className="shrink-0 text-success" />
          {done}
        </p>
      ) : (
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={() => {
            sendFunnelEvent("cta_click", `pro_interest_${place}`);
            setClicked(true);
          }}
        >
          {label}
        </Button>
      )}
      <p role="status" className="mt-3 text-sm text-muted">
        {clicked ? doneNote : note}
      </p>
    </div>
  );
}
