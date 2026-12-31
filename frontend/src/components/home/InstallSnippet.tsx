"use client";

import { CopyButton } from "@/components/check/CopyButton";
import { sendFunnelEvent } from "@/lib/funnel";
import type { Locale } from "@/lib/i18n";
import { PROBE_SNIPPET, PROBE_URL } from "@/lib/probe";

const COPY = {
  en: { label: "The script", copy: "Copy the script", copied: "Copied", failed: "Copy it from here", source: "Read the code on GitHub" },
  pt: { label: "O script", copy: "Copiar o script", copied: "Copiado", failed: "Copie daqui", source: "Ver o código no GitHub" },
} satisfies Record<Locale, unknown>;

/** A linha para colar no app, com o botão de copiar (cta_click "probe_copy_<onde>", no painel do admin em Clicks). */
export function InstallSnippet({ place, locale }: { place: "hero" | "shared"; locale: Locale }) {
  const t = COPY[locale];
  return (
    <div className="min-w-0 text-left">
      <pre tabIndex={0} aria-label={t.label} className="zone-blast overflow-x-auto rounded-lg border border-line-strong bg-card p-4 font-mono text-[13px] leading-relaxed text-ink">
        <code>{PROBE_SNIPPET}</code>
      </pre>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <CopyButton text={PROBE_SNIPPET} label={t.copy} copiedLabel={t.copied} failedLabel={t.failed} variant="primary" size="lg" onCopy={() => sendFunnelEvent("cta_click", `probe_copy_${place}`)} />
        <a href={PROBE_URL} data-cta={`probe_github_${place}`} className="inline-flex min-h-11 items-center font-semibold">
          {t.source}
        </a>
      </div>
    </div>
  );
}
