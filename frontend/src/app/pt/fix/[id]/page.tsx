import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FixFlow } from "@/components/fix/FixFlow";
import { UUID_RE } from "@/lib/server/db";

export const metadata: Metadata = {
  title: "Corrigir no GitHub",
  robots: { index: false, follow: false },
};

/** O pedido de correção: /fix/<id>?k=<chave>[&session_id=][&github=]. Sem a chave, nada aparece. */
export default async function FixPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const query = await searchParams;
  const k = typeof query.k === "string" ? query.k : null;
  if (!UUID_RE.test(id) || !k) notFound();
  const sessionId = typeof query.session_id === "string" ? query.session_id : undefined;
  const github = typeof query.github === "string" ? query.github : undefined;
  return (
    <div className="container-page max-w-4xl py-12 sm:py-16">
      <p className="eyebrow">Pearcrow Fix</p>
      <div className="mt-4">
        <FixFlow id={id} k={k} sessionId={sessionId} locale="pt" githubNotice={github} />
      </div>
    </div>
  );
}
