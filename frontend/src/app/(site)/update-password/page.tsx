import type { Metadata } from "next";
import { UpdatePasswordForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Choose a new password", description: "Choose a new password.", alternates: { canonical: "/update-password" }, robots: { index: false } };

export default function Page() {
  return <UpdatePasswordForm />;
}
