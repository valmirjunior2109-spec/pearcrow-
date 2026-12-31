import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FoundingPage } from "@/components/founding/FoundingPage";
import { FOUNDING_COPY } from "@/content/founding";
import { FOUNDING_PLAN_ON_SALE, PRICING_ANCHOR } from "@/lib/founding";
import { SITE_NAME } from "@/lib/site";

const t = FOUNDING_COPY.pt.meta;

export const metadata: Metadata = {
  title: { absolute: `${t.title} · ${SITE_NAME}` },
  description: t.description,
  alternates: { canonical: "/pt/founding", languages: { "en-US": "/founding", "pt-BR": "/pt/founding" } },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "pt_BR", url: "/pt/founding", title: t.title, description: t.description },
  twitter: { card: "summary_large_image", title: t.title, description: t.description },
};

export default function FoundingPt() {
  // fora de venda: o link antigo leva para a oferta que existe
  if (!FOUNDING_PLAN_ON_SALE) redirect(`/pt/#${PRICING_ANCHOR}`);
  return <FoundingPage locale="pt" />;
}
