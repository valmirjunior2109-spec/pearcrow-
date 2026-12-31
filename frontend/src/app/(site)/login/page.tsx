import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to Pearcrow.", alternates: { canonical: "/login" } };

export default function Page() {
  return <LoginForm />;
}
