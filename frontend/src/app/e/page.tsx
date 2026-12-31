import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { InstallSnippet } from "@/components/home/InstallSnippet";
import { WaitlistTracker } from "@/components/waitlist/WaitlistTracker";
import { parseSharedProblem, PROBE_CAUSES, sharedProblemQuery, sharedProblemTitle } from "@/lib/probe";
import { SITE_NAME } from "@/lib/site";

/**
 * O link que sai do botão "Share" do script open source. Mostra o tipo do problema e o que tentar, para quem lê o post
 * no Reddit, X ou Discord. Tudo vem da URL, só por códigos fixos (lib/probe.ts): nada é lido nem gravado no banco.
 */

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const problem = parseSharedProblem(await searchParams);
  if (!problem) return { robots: { index: false, follow: false } };
  const title = sharedProblemTitle(problem);
  const description = `${PROBE_CAUSES[problem.cause].why} Caught in a live app with Pearcrow's open-source script.`;
  const image = `/e/og?${sharedProblemQuery(problem)}`;
  return {
    title: { absolute: `${title} · ${SITE_NAME}` },
    description,
    alternates: { canonical: "/" },
    robots: { index: false, follow: false },
    openGraph: { siteName: SITE_NAME, type: "website", title, description, images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SharedProblemPage({ searchParams }: { searchParams: SearchParams }) {
  const problem = parseSharedProblem(await searchParams);
  if (!problem) redirect("/");
  const { why, fix } = PROBE_CAUSES[problem.cause];

  return (
    <div className="container-page grid gap-14 pb-10 pt-14 sm:pt-20">
      <WaitlistTracker />
      <section aria-labelledby="problem-heading" className="max-w-3xl">
        <p className="text-muted">Someone caught this in their live app:</p>
        <h1 id="problem-heading" className="mt-3 text-3xl font-bold leading-[1.1] sm:text-5xl">
          {sharedProblemTitle(problem)}
        </h1>
        {problem.count > 1 && <p className="mt-3 font-semibold text-critical">Seen {problem.count} times in one session</p>}
        <dl className="mt-8 grid gap-5 text-lg">
          <div>
            <dt className="font-semibold">Likely cause</dt>
            <dd className="text-muted">{why}</dd>
          </div>
          <div>
            <dt className="font-semibold">What to try</dt>
            <dd className="text-muted">{fix}</dd>
          </div>
        </dl>
        <p className="mt-6 text-sm text-muted">The cause is a guess from the status and the error message. This link doesn&apos;t say which app it is.</p>
      </section>
      <section aria-labelledby="yours-heading" className="max-w-3xl">
        <h2 id="yours-heading" className="text-2xl font-bold sm:text-3xl">
          Is your app hiding one too?
        </h2>
        <p className="mb-5 mt-3 text-lg text-muted">
          Paste this as the first script in your page&apos;s head, deploy, and open your app with <code className="whitespace-nowrap font-mono">?pearcrow</code> at the end of the address. Open source, no account.
        </p>
        <InstallSnippet place="shared" locale="en" />
        <p className="mt-5">
          <Link href="/#how-it-works">How it works</Link>
        </p>
      </section>
    </div>
  );
}
