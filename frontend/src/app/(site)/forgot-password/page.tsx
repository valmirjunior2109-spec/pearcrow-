import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Reset your password", description: "Get a link to choose a new password.", alternates: { canonical: "/forgot-password" }, robots: { index: false } };

export default function Page() {
  return <ForgotPasswordForm />;
}
