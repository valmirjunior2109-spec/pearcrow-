import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { verificationToken, VERIFY_META } from "@/lib/server/signup-verify";
import { SITE_URL } from "@/lib/site";
/** As versões do app de demonstração. */
const DEMO_VARIANTS = ["ok", "broken", "field", "bugs"] as const;

/**
 * O app de demonstração do teste de cadastro (/demo/ok e /demo/broken): um "app" de mentira, com cadastro,
 * para mostrar o teste funcionando sem app próprio. /demo/ok cria a conta; /demo/broken devolve 500, como
 * um cadastro quebrado de verdade; /demo/field recusa o e-mail com 422, para o teste apontar o campo.
 * /demo/bugs é o app com três problemas de propósito para o teste grátis achar (o vídeo e as demonstrações usam):
 * um link para uma página que não existe, um crash de JavaScript no /dashboard e uma requisição que devolve 401.
 * Nada é gravado. A meta tag de dono é a do próprio site.
 */

export async function generateMetadata(): Promise<Metadata> {
  const host = new URL(SITE_URL).hostname.replace(/^www\./, "");
  return {
    title: "Acme Notes · Pearcrow demo app",
    robots: { index: false, follow: false },
    other: { [VERIFY_META]: [verificationToken(host), verificationToken(`www.${host}`)] },
  };
}

export default async function DemoLayout({ children, params }: { children: ReactNode; params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (!DEMO_VARIANTS.includes(variant as (typeof DEMO_VARIANTS)[number])) notFound();
  return (
    <div className="container-page max-w-xl py-12 sm:py-16">
      <p className="eyebrow">Demo app · {variant === "bugs" ? "three bugs on purpose" : variant === "broken" ? "sign-up is broken on purpose" : variant === "field" ? "sign-up rejects every email on purpose" : "sign-up works"}</p>
      {children}
    </div>
  );
}
