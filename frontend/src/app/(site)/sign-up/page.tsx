import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Create your account", description: "Find out which clients actually make your agency money. Free during early access.", alternates: { canonical: "/sign-up" } };

export default function Page() {
  return <SignUpForm />;
}
