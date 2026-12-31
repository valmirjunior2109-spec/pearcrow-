import { DemoSignupForm } from "@/components/demo/DemoSignupForm";

export default async function DemoSignup({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  return (
    <>
      <h1 className="mt-3 text-3xl font-bold">Create your account</h1>
      <DemoSignupForm variant={variant} />
    </>
  );
}
