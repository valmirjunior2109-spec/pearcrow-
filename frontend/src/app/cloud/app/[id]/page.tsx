import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CloudAppView } from "@/components/cloud/CloudAppView";
import { UUID_RE } from "@/lib/server/db";

export const metadata: Metadata = {
  title: "Pearcrow Cloud",
  // painel de um cliente: nunca no Google
  robots: { index: false, follow: false },
};

export default async function CloudAppPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  return <CloudAppView id={id} />;
}
