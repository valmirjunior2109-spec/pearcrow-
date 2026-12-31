"use client";

import { Copy } from "lucide-react";
import { CopyButton } from "@/components/check/CopyButton";
import { sendFunnelEvent } from "@/lib/funnel";

export const STILLWORKS_COMMAND = "npx stillworks dev";

/**
 * O comando do stillworks no hero, com o botão de copiar. Copiar conta como clique no funil (cta_click
 * "hero_stillworks_copy"), para comparar com quem testa o app publicado pelo formulário logo abaixo.
 */
export function StillworksCommand({ label, copy, copied, failed }: { label: string; copy: string; copied: string; failed: string }) {
  return (
    <div>
      <p className="text-[15px] font-semibold">{label}</p>
      <div className="mt-2 flex items-center gap-2 rounded-md border border-line-strong bg-card py-1.5 pl-4 pr-1.5 shadow-pixel">
        <code className="min-w-0 flex-1 truncate font-mono text-[15px] sm:text-base">
          <span aria-hidden="true" className="select-none text-muted">$ </span>
          {STILLWORKS_COMMAND}
        </code>
        <CopyButton
          text={STILLWORKS_COMMAND}
          label={copy}
          copiedLabel={copied}
          failedLabel={failed}
          icon={<Copy aria-hidden="true" className="h-4 w-4" />}
          onCopy={(ok) => ok && sendFunnelEvent("cta_click", "hero_stillworks_copy")}
        />
      </div>
    </div>
  );
}
