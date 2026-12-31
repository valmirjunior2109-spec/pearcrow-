"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";


/** O formulário de cadastro do app de demonstração. Envia para /api/demo/signup, que não grava nada. */
export function DemoSignupForm({ variant }: { variant: string }) {
  const ids = { name: useId(), email: useId(), password: useId(), terms: useId() };
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setEmailError(null);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch(`/api/demo/signup?v=${variant}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }).catch(() => null);
    if (response?.ok) return router.push(`/demo/${variant}/welcome`);
    const body = (await response?.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    if (body?.error?.code === "EMAIL_INVALID") setEmailError(body.error.message ?? "Email address is invalid.");
    else setError("Something went wrong. Please try again.");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      <div>
        <label htmlFor={ids.name} className="font-semibold">Full name</label>
        <Input id={ids.name} name="name" required autoComplete="name" className="mt-1" />
      </div>
      <div>
        <label htmlFor={ids.email} className="font-semibold">Email</label>
        <Input
          id={ids.email}
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? `${ids.email}-error` : undefined}
          className="mt-1"
        />
        {emailError && (
          <p id={`${ids.email}-error`} className="mt-1 text-sm font-semibold text-critical">
            {emailError}
          </p>
        )}
      </div>
      <div>
        <label htmlFor={ids.password} className="font-semibold">Password</label>
        <Input id={ids.password} name="password" type="password" required minLength={8} autoComplete="new-password" className="mt-1" />
      </div>
      <label htmlFor={ids.terms} className="flex items-center gap-2">
        <input id={ids.terms} name="terms" type="checkbox" required className="h-5 w-5" /> I agree to the terms
      </label>
      <Button type="submit" size="lg" disabled={busy}>Create account</Button>
      <p role="alert" className={error ? "error font-semibold text-critical" : "sr-only"}>{error ?? ""}</p>
    </form>
  );
}
