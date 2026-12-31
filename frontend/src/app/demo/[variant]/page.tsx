import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { DemoNotes } from "./DemoNotes";

export default async function DemoHome({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (variant === "bugs") {
    // o app com problemas de propósito: o link de preços leva a uma página que não existe, o painel quebra no
    // navegador e as notas pedem uma API que recusa (401)
    return (
      <>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Acme Notes</h1>
        <p className="mt-4 text-lg text-muted">Notes for your team, built with AI. This is a demo app with bugs on purpose, for the Pearcrow check.</p>
        <nav className="mt-6 flex flex-wrap gap-4 font-semibold">
          <Link href="/demo/bugs/pricing">Pricing</Link>
          <Link href="/demo/bugs/dashboard">Dashboard</Link>
        </nav>
        <DemoNotes />
      </>
    );
  }
  return (
    <>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Acme Notes</h1>
      <p className="mt-4 text-lg text-muted">Notes for your team. This is a demo app the Pearcrow sign-up test runs against.</p>
      <Link href={`/demo/${variant}/signup`} className={buttonClasses("primary", "lg", "mt-8")}>
        Sign up
      </Link>
    </>
  );
}
