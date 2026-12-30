import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";
import { HOME_COPY } from "@/content/home";
import { SITE_NAME } from "@/lib/site";

const t = HOME_COPY.pt.meta;
const ogTitle = `${SITE_NAME}: a IA fez o seu app, a gente vigia todo dia`;

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME}: ${t.title}` },
  description: t.description,
  keywords: t.keywords,
  alternates: { canonical: "/pt", languages: { "en-US": "/", "pt-BR": "/pt" } },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "pt_BR", alternateLocale: ["en_US"], url: "/pt", title: ogTitle, description: t.description },
  twitter: { card: "summary_large_image", title: ogTitle, description: t.description },
};

export default function HomePt() {
  return <HomePage locale="pt" />;
}
