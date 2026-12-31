import type { Metadata } from "next";
import { ProjectDetail } from "@/components/app/pages/ProjectDetail";

export const metadata: Metadata = { title: "Project" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProjectDetail key={id} id={id} />;
}
