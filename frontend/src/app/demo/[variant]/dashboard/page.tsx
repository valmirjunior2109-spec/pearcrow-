import { notFound } from "next/navigation";
import { DemoDashboard } from "./DemoDashboard";

/** O painel do app de demonstração: só existe em /demo/bugs, onde quebra no navegador de propósito. */
export default async function DemoDashboardPage({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (variant !== "bugs") notFound();
  return (
    <>
      <h1 className="mt-3 text-3xl font-bold">Dashboard</h1>
      <DemoDashboard />
    </>
  );
}
