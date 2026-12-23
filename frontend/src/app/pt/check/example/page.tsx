import type { Metadata } from "next";
import { ExampleReport } from "@/components/check/ExampleReport";
import { SITE_NAME } from "@/lib/site";

const title = "Relatório de exemplo do teste do app";
const description = "Um relatório completo da Pearcrow de um app de demonstração com bugs de propósito: um erro de JavaScript, uma requisição com falha e páginas quebradas, com a evidência e um prompt para o seu agente de código.";

export const metadata: Metadata = {
  title: { absolute: `${title} · ${SITE_NAME}` },
  description,
  alternates: { canonical: "/pt/check/example", languages: { "en-US": "/check/example", "pt-BR": "/pt/check/example" } },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "pt_BR", url: "/pt/check/example", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function ExampleReportPtPage() {
  return <ExampleReport locale="pt" />;
}
