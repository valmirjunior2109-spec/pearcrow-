import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";
import { HOME_COPY } from "@/content/home";
import { SITE_NAME } from "@/lib/site";
import { WAITLIST_PATH } from "@/lib/waitlist";

const t = HOME_COPY.en.meta;
const ogTitle = `${SITE_NAME}: ${t.title}`;

export const metadata: Metadata = {
  title: { absolute: ogTitle },
  description: t.description,
  keywords: t.keywords,
  alternates: { canonical: WAITLIST_PATH, languages: { "en-US": "/", "pt-BR": "/pt" } },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US", alternateLocale: ["pt_BR"], url: WAITLIST_PATH, title: ogTitle, description: t.description },
  twitter: { card: "summary_large_image", title: ogTitle, description: t.description },
};

export default function Home() {
  return <HomePage locale="en" />;
}
