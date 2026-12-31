"use client";

import { useId, useState, type FormEvent } from "react";
import { ArrowRight, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PixelIcon, PixelLoader } from "@/components/ui/Pixel";
import { sendFunnelEvent } from "@/lib/funnel";
import { cn } from "@/lib/cn";
import type { FailingField, SignupResult, SignupVerdict } from "@/lib/check/signup";
import { CopyButton } from "./CopyButton";

/**
 * O teste de cadastro (/check/signup): a pessoa cola a URL, recebe a meta tag que prova que o site é dela,
 * publica a tag e roda o teste. O teste cria uma conta de verdade, por isso a prova vem antes.
 */

const VERDICT: Record<SignupVerdict, { label: string; tone: string; icon: "pass" | "fail" | "inconclusive" }> = {
  pass: { label: "Sign-up works", tone: "border-success", icon: "pass" },
  fail: { label: "Sign-up is broken", tone: "border-critical", icon: "fail" },
  unclear: { label: "Couldn't tell", tone: "border-line-strong", icon: "inconclusive" },
  blocked: { label: "Blocked by a CAPTCHA", tone: "border-line-strong", icon: "inconclusive" },
  not_found: { label: "No sign-up form found", tone: "border-line-strong", icon: "inconclusive" },
};

interface ApiError {
  error?: { message?: string; code?: string };
}

async function post<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch("/api/signup-test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = (await response.json().catch(() => ({}))) as T & ApiError;
  if (!response.ok) throw new Error(data.error?.message ?? "Something went wrong. Please try again.");
  return data;
}

export function SignupTest({ defaultUrl = "" }: { defaultUrl?: string }) {
  const ids = { url: useId(), signup: useId(), error: useId() };
  const [url, setUrl] = useState(defaultUrl);
  const [signupUrl, setSignupUrl] = useState("");
  const [tag, setTag] = useState<{ host: string; metaTag: string } | null>(null);
  const [result, setResult] = useState<SignupResult | null>(null);
  const [busy, setBusy] = useState<"token" | "run" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function getTag(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!url.trim()) return setError("Enter your app's URL, like myapp.vercel.app.");
    setBusy("token");
    setError(null);
    setResult(null);
    try {
      setTag(await post<{ host: string; metaTag: string }>({ action: "token", url }));
      sendFunnelEvent("cta_click", "signup_test_tag");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function run() {
    if (busy) return;
    setBusy("run");
    setError(null);
    setResult(null);
    sendFunnelEvent("cta_click", "signup_test_run");
    try {
      setResult(await post<SignupResult>({ action: "run", url, signupUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={getTag} noValidate className="space-y-3" aria-label="Get your verification tag">
        <label htmlFor={ids.url} className="font-semibold">
          1. Your app&apos;s URL
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id={ids.url}
            type="url"
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="myapp.vercel.app"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setTag(null);
            }}
            disabled={Boolean(busy)}
            className="font-mono"
          />
          <Button type="submit" disabled={Boolean(busy)} className="sm:min-w-[11rem]">
            {busy === "token" ? <PixelLoader /> : null}
            Get my tag
          </Button>
        </div>
      </form>

      {tag && (
        <section aria-labelledby="tag-heading" className="space-y-3">
          <h2 id="tag-heading" className="font-semibold">
            2. Prove {tag.host} is yours
          </h2>
          <p className="text-[15px] text-muted">
            This test creates a real account in your app, so it only runs on sites whose owner adds this tag to the home page&apos;s <code>&lt;head&gt;</code>. Add it, deploy, then run the test.
          </p>
          <pre className="overflow-x-auto rounded-md border border-line bg-surface p-3 font-mono text-sm">{tag.metaTag}</pre>
          <CopyButton text={() => tag.metaTag} label="Copy tag" copiedLabel="Tag copied" failedLabel="Select the tag above and copy it:" variant="secondary" icon={<Copy aria-hidden="true" className="h-4 w-4" />} />
          <p className="text-sm text-muted">
            Lovable, Bolt or v0: ask the agent &quot;add this meta tag to the head of index.html&quot; and paste it. Next.js: put it in <code>metadata.other</code> or the root layout.
          </p>

          <div className="space-y-2 pt-3">
            <label htmlFor={ids.signup} className="font-semibold">
              3. Sign-up page <span className="font-normal text-muted">(optional, if we can&apos;t find it from the home page)</span>
            </label>
            <Input id={ids.signup} type="url" inputMode="url" autoCapitalize="none" spellCheck={false} placeholder={`${tag.host}/signup`} value={signupUrl} onChange={(e) => setSignupUrl(e.target.value)} disabled={Boolean(busy)} className="font-mono" />
          </div>
          <Button size="lg" onClick={run} disabled={Boolean(busy)}>
            {busy === "run" ? (
              <>
                <PixelLoader />
                Testing sign-up… (up to 45 s)
              </>
            ) : (
              <>
                Verify and test my sign-up
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </>
            )}
          </Button>
          <p className="text-sm text-muted">
            We fill the form with a new test account (signup-test-…@pearcrow.com), submit it once and watch what happens. We never solve CAPTCHAs or click anything outside the sign-up form.
          </p>
        </section>
      )}

      <p id={ids.error} role="alert" className={error ? "font-semibold text-critical" : "sr-only"}>
        {error ?? ""}
      </p>

      {result && <SignupReport result={result} />}
    </div>
  );
}

const FIELD_SOURCE: Record<FailingField["source"], string> = {
  app: "Your app marked this field as invalid.",
  browser: "The browser blocked the form on this field, so it never reached your server.",
  server: "Your server rejected this field in its response.",
};

/** O campo em que o cadastro quebrou, logo abaixo do veredito: é a primeira coisa que a pessoa precisa ver. */
function FailingFieldCallout({ field, fail }: { field: FailingField; fail: boolean }) {
  return (
    <div className={cn("rounded-md border-l-4 bg-surface p-4", fail ? "border-critical" : "border-line-strong")}>
      <p className="text-sm font-semibold uppercase tracking-wide text-muted">Broke at</p>
      <p className="mt-1 text-lg font-bold">
        {field.label} <span className="font-normal text-muted">field</span>
      </p>
      {field.message && <p className="mt-1 font-mono text-sm break-words">&ldquo;{field.message}&rdquo;</p>}
      <p className="mt-2 text-sm text-muted">{FIELD_SOURCE[field.source]}</p>
    </div>
  );
}

function SignupReport({ result }: { result: SignupResult }) {
  const v = VERDICT[result.verdict];
  return (
    <section aria-labelledby="result-heading" className={cn("space-y-5 rounded-md border-2 bg-card p-5 sm:p-6", v.tone)}>
      <div className="flex items-start gap-3">
        <PixelIcon name={v.icon} size={20} className={cn("mt-1 shrink-0", result.verdict === "pass" ? "text-success" : result.verdict === "fail" ? "text-critical" : "")} />
        <div>
          <h2 id="result-heading" className="text-2xl font-bold">
            {v.label}
          </h2>
          <p className="mt-1">{result.summary}</p>
        </div>
      </div>

      {result.failingField && <FailingFieldCallout field={result.failingField} fail={result.verdict === "fail"} />}

      <ol className="space-y-2">
        {result.steps.map((step, i) => (
          <li key={`${step.label}-${i}`} className="flex items-start gap-2 text-[15px]">
            <PixelIcon name={step.ok ? "pass" : "fail"} size={14} className={cn("mt-1 shrink-0", step.ok ? "text-success" : "text-critical")} />
            <span>
              <span className="font-semibold">{step.label}</span>
              {step.detail ? <span className="text-muted"> · {step.detail}</span> : null}
            </span>
          </li>
        ))}
      </ol>

      {(result.failedRequests.length > 0 || result.jsErrors.length > 0) && (
        <div className="space-y-1">
          <h3 className="font-semibold">Evidence</h3>
          <ul className="space-y-1 font-mono text-sm break-all">
            {[...result.failedRequests, ...result.jsErrors].map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      {(result.screenshots.form || result.screenshots.after) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {result.screenshots.form && (
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL gerada no servidor */}
              <img src={result.screenshots.form} alt="The sign-up form, filled in" className="h-auto w-full rounded-md border border-line" />
              <figcaption className="mt-1 text-sm text-muted">Before submitting</figcaption>
            </figure>
          )}
          {result.screenshots.after && (
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL gerada no servidor */}
              <img
                src={result.screenshots.after}
                alt={result.failingField ? `The app after submitting the form, with the ${result.failingField.label} field outlined in red` : "The app after submitting the form"}
                className="h-auto w-full rounded-md border border-line"
              />
              <figcaption className="mt-1 text-sm text-muted">After submitting{result.failingField ? ` · ${result.failingField.label} outlined in red` : ""}</figcaption>
            </figure>
          )}
        </div>
      )}

      {result.signupUrl && (
        <p className="text-sm text-muted">
          Test account: <span className="font-mono">{result.testEmail}</span>. You can delete it from your app&apos;s users.
        </p>
      )}
    </section>
  );
}
