import type { Metadata } from "next";
import { SignupTest } from "@/components/check/SignupTest";
import { SITE_NAME } from "@/lib/site";

const title = "Test your app's sign-up in a real browser";
const description = "Pearcrow fills your sign-up form with a new test account, submits it and tells you whether the account was created, with screenshots and the failing request.";

export const metadata: Metadata = {
  title: { absolute: `${title} · ${SITE_NAME}` },
  description,
  alternates: { canonical: "/check/signup" },
  openGraph: { siteName: SITE_NAME, type: "website", url: "/check/signup", title, description },
};

export default async function SignupTestPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = (await searchParams).url;
  const url = typeof raw === "string" ? raw.slice(0, 300) : "";
  return (
    <div className="container-page max-w-3xl py-12 sm:py-16">
      <p className="eyebrow">Pearcrow Check · Beta</p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Does your sign-up actually work?</h1>
      <p className="mt-4 text-lg text-muted">
        The free check only reads public pages. This test goes one step further: it fills your sign-up form with a new test account, submits it, and tells you whether the
        account was created. Free while in beta.
      </p>
      <p className="mt-3 text-[15px] text-muted">
        No app handy? Try it on our demo app, where sign-up is broken on purpose: paste <code>pearcrow.com/demo/broken</code> below (or{" "}
        <code>pearcrow.com/demo/ok</code> to see a pass, or <code>pearcrow.com/demo/field</code> to see it point at the field that breaks).
      </p>
      <div className="mt-10">
        <SignupTest defaultUrl={url} />
      </div>
    </div>
  );
}
