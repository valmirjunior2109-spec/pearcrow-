"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AuthError } from "@supabase/supabase-js";
import { ErrorNote, TextField } from "@/components/app/kit";
import { Button } from "@/components/ui/Button";
import { track } from "@/lib/analytics";
import { PRICE_LABEL, TRIAL_DAYS } from "@/lib/billing";
import { getSupabase } from "@/lib/supabase-browser";

/** Sign-up, sign-in and password screens, on Supabase Auth. */

const MIN_PASSWORD = 8;

function message(error: AuthError | Error): string {
  const code = "code" in error ? error.code : undefined;
  if (code === "invalid_credentials") return "That email and password don't match. Try again or reset your password.";
  if (code === "email_not_confirmed") return "Confirm your email first: open the link we sent when you signed up.";
  if (code === "user_already_exists" || code === "email_exists") return "There is already an account with this email. Sign in instead.";
  if (code === "same_password") return "Choose a password different from the current one.";
  if (code === "signup_disabled") return "New accounts are closed right now. Please try again later.";
  if (code?.startsWith("over_")) return "Too many attempts. Please wait a few minutes and try again.";
  if (code === "weak_password") return error.message;
  if (/fetch|network/i.test(error.message)) return "We couldn't reach the server. Check your connection and try again.";
  return error.message || "Something went wrong. Please try again.";
}

function Frame({ title, children, footer }: { title: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="container-page flex justify-center py-12 sm:py-20">
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-bold">{title}</h1>
        <div className="mt-6 rounded-xl border border-line bg-card p-5 sm:p-6">{children}</div>
        {footer && <p className="mt-5 text-center text-[15px]">{footer}</p>}
      </div>
    </div>
  );
}

function useAuthAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  type Client = NonNullable<Awaited<ReturnType<typeof getSupabase>>>;
  async function run(action: (db: Client) => Promise<{ error: AuthError | null }>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const db = await getSupabase();
      if (!db) throw new Error("Accounts aren't available in this environment yet.");
      const { error: failed } = await action(db);
      if (failed) throw failed;
      return true;
    } catch (reason) {
      setError(message(reason as Error));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

/** Someone who is already signed in goes straight to the app. */
function useSkipIfSignedIn() {
  const router = useRouter();
  useEffect(() => {
    void (async () => {
      const db = await getSupabase();
      const session = db ? (await db.auth.getSession()).data.session : null;
      if (session) router.replace("/app");
    })();
  }, [router]);
}

export function LoginForm() {
  const router = useRouter();
  const { busy, error, run } = useAuthAction();
  useSkipIfSignedIn();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (await run((db) => db.auth.signInWithPassword({ email: String(form.get("email")).trim(), password: String(form.get("password")) }))) router.replace("/app");
  }
  return (
    <Frame
      title="Sign in"
      footer={
        <>
          New to Pearcrow? <Link href="/sign-up">Create an account</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <TextField label="Email" name="email" type="email" autoComplete="email" required />
        <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        <p className="text-center text-[15px]">
          <Link href="/forgot-password">Forgot your password?</Link>
        </p>
      </form>
    </Frame>
  );
}

export function SignUpForm() {
  const router = useRouter();
  const { busy, error, run } = useAuthAction();
  const [sentTo, setSentTo] = useState<string | null>(null);
  useSkipIfSignedIn();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    let signedIn = false;
    const ok = await run(async (db) => {
      const { data, error: failed } = await db.auth.signUp({
        email,
        password: String(form.get("password")),
        options: { data: { full_name: String(form.get("name")).trim() }, emailRedirectTo: `${window.location.origin}/app` },
      });
      signedIn = Boolean(data.session);
      return { error: failed };
    });
    if (!ok) return;
    track("signed_up");
    if (signedIn) router.replace("/app");
    else setSentTo(email);
  }
  if (sentTo)
    return (
      <Frame title="Check your inbox">
        <p role="status">
          We sent a link to <strong className="font-semibold">{sentTo}</strong>. Open it to confirm your email and set up your agency.
        </p>
        <p className="mt-3 text-[15px] text-muted">
          Nothing there after a few minutes? Look in spam. If you already had an account, <Link href="/login">sign in</Link> instead.
        </p>
      </Frame>
    );
  return (
    <Frame
      title="Create your account"
      footer={
        <>
          Already have one? <Link href="/login">Sign in</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <TextField label="Your name" name="name" autoComplete="name" required maxLength={120} />
        <TextField label="Work email" name="email" type="email" autoComplete="email" required />
        <TextField label="Password" name="password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} hint={`At least ${MIN_PASSWORD} characters.`} />
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Creating…" : "Create account"}
        </Button>
        <p className="text-[14px] text-muted">
          {TRIAL_DAYS} days free, then {PRICE_LABEL}. You add a card in the next step. By signing up you agree to the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.
        </p>
      </form>
    </Frame>
  );
}

export function ForgotPasswordForm() {
  const { busy, error, run } = useAuthAction();
  const [sent, setSent] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    if (await run((db) => db.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/update-password` }))) setSent(true);
  }
  return (
    <Frame title="Reset your password" footer={<Link href="/login">Back to sign in</Link>}>
      {sent ? (
        <p role="status">If there is an account with that email, a link to choose a new password is on its way.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <TextField label="Email" name="email" type="email" autoComplete="email" required />
          <ErrorNote>{error}</ErrorNote>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Sending…" : "Email me a link"}
          </Button>
        </form>
      )}
    </Frame>
  );
}

export function UpdatePasswordForm() {
  const router = useRouter();
  const { busy, error, setError, run } = useAuthAction();
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    // getSession waits for the link's token (in the address) to become a session
    void (async () => {
      const db = await getSupabase();
      setReady(Boolean(db && (await db.auth.getSession()).data.session));
    })();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("again")) return setError("The two passwords don't match.");
    if (await run((db) => db.auth.updateUser({ password }))) router.replace("/app");
  }
  return (
    <Frame title="Choose a new password">
      {ready === null ? (
        <p role="status">One moment…</p>
      ) : ready ? (
        <form onSubmit={submit} className="space-y-4">
          <TextField label="New password" name="password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} hint={`At least ${MIN_PASSWORD} characters.`} />
          <TextField label="Repeat it" name="again" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} />
          <ErrorNote>{error}</ErrorNote>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Saving…" : "Save password"}
          </Button>
        </form>
      ) : (
        <p>
          This link has expired or was already used. <Link href="/forgot-password">Ask for a new one</Link>.
        </p>
      )}
    </Frame>
  );
}
