import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GO_SLUGS, GoLanding, goCopy } from "@/components/check/GoLanding";
import { SITE_NAME } from "@/lib/site";

/** As páginas de destino dos anúncios em português (components/check/GoLanding.tsx). */

export const dynamicParams = false;

export function generateStaticParams() {
  return GO_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const copy = goCopy((await params).slug, "pt");
  if (!copy) return {};
  return { title: { absolute: `${copy.title} · ${SITE_NAME}` }, description: copy.sub, robots: { index: false, follow: false } };
}

export default async function AdLandingPagePt({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!goCopy(slug, "pt")) notFound();
  return <GoLanding slug={slug} locale="pt" />;
}
