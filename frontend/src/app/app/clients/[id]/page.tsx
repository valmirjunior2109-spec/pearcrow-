import type { Metadata } from "next";
import { ClientDetail } from "@/components/app/pages/ClientDetail";

export const metadata: Metadata = { title: "Client" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClientDetail key={id} id={id} />;
}
