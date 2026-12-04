import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth-forms";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create your workspace — Storyflow" };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <div>
      <p className="eyebrow">New workspace</p>
      <h1 className="mt-3 font-display text-4xl tracking-tight text-ivory">Create your workspace</h1>
      <p className="mt-3 text-sm text-muted">
        Real accounts, real sessions. Your projects stay private to you.
      </p>

      <div className="mt-8">
        <RegisterForm />
      </div>
    </div>
  );
}
