import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";
import { HOME_COPY } from "@/content/home";
import { SITE_NAME } from "@/lib/site";
import { WAITLIST_PATH } from "@/lib/waitlist";

const t = HOME_COPY.en.meta;
// a prévia de link diz a promessa (o app vigiado todo dia) e a descrição, o que o produto faz
const ogTitle = `${SITE_NAME}: your AI built the app, we watch it every day`;

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME}: ${t.title}` },
  description: t.description,
  keywords: t.keywords,
  alternates: { canonical: WAITLIST_PATH, languages: { "en-US": "/", "pt-BR": "/pt" } },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US", alternateLocale: ["pt_BR"], url: WAITLIST_PATH, title: ogTitle, description: t.description },
  twitter: { card: "summary_large_image", title: ogTitle, description: t.description },
};

export default function Home() {
  return <HomePage locale="en" />;
}
