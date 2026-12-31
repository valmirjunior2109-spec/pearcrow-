import type { Metadata } from "next";
import { CloudPage } from "@/components/cloud/CloudPage";
import { CLOUD_COPY } from "@/content/cloud";

const { title, description } = CLOUD_COPY.pt.meta;
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/pt/cloud", languages: { "en-US": "/cloud", "pt-BR": "/pt/cloud", "x-default": "/cloud" } },
  openGraph: { title, description, url: "/pt/cloud" },
};

export default function Page() {
  return <CloudPage locale="pt" />;
}
