import type { ReactNode } from "react";
import { HTML_LANG, type Locale } from "@/lib/i18n";

/** Moldura das páginas de texto (privacidade, termos e segurança). */
export function LegalPage({ title, updated, locale = "en", children }: { title: string; updated: string; locale?: Locale; children: ReactNode }) {
  return (
    <article lang={HTML_LANG[locale]} className="container-page max-w-3xl py-14 sm:py-20">
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      <p className="mt-2 text-muted">{locale === "pt" ? "Atualizado em" : "Last updated:"} {updated}</p>
      <div className="prose-legal mt-6">{children}</div>
    </article>
  );
}
