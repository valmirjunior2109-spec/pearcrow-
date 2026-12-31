import type { Metadata } from "next";
import { CloudExample } from "@/components/cloud/CloudPage";
import { CLOUD_COPY } from "@/content/cloud";

export const metadata: Metadata = { title: CLOUD_COPY.en.example, description: CLOUD_COPY.en.meta.description, alternates: { canonical: "/cloud/example" }, robots: { index: false } };
// as datas do exemplo acompanham o dia
export const revalidate = 3600;

export default function Page() {
  // eslint-disable-next-line react-hooks/purity -- página gerada no servidor uma vez por hora
  return <CloudExample locale="en" now={Date.now()} />;
}
