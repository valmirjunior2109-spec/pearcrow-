import type { Metadata } from "next";
import { CloudExample } from "@/components/cloud/CloudPage";
import { CLOUD_COPY } from "@/content/cloud";

export const metadata: Metadata = { title: CLOUD_COPY.pt.example, description: CLOUD_COPY.pt.meta.description, alternates: { canonical: "/pt/cloud/example" }, robots: { index: false } };
// as datas do exemplo acompanham o dia
export const revalidate = 3600;

export default function Page() {
  // eslint-disable-next-line react-hooks/purity -- página gerada no servidor uma vez por hora
  return <CloudExample locale="pt" now={Date.now()} />;
}
