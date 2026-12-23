import type { Metadata } from "next";
import { ExampleReport } from "@/components/check/ExampleReport";
import { SITE_NAME } from "@/lib/site";

const title = "Example app check report";
const description = "A full Pearcrow report of a demo app with bugs on purpose: a JavaScript crash, a failed request and broken pages, each with the evidence and a prompt for your coding agent.";

export const metadata: Metadata = {
  title: { absolute: `${title} · ${SITE_NAME}` },
  description,
  alternates: { canonical: "/check/example", languages: { "en-US": "/check/example", "pt-BR": "/pt/check/example" } },
  openGraph: { siteName: SITE_NAME, type: "website", url: "/check/example", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function ExampleReportPage() {
  return <ExampleReport locale="en" />;
}
