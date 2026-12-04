import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Sign in — Storyflow" };

const DEMO_EMAIL = "demo@storyflow.local";
const DEMO_PASSWORD = "storyflow-demo";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  const demoReady = Boolean(db.prepare("SELECT id FROM users WHERE email = ?").get(DEMO_EMAIL));

  return (
    <div>
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-3 font-display text-4xl tracking-tight text-ivory">Sign in</h1>
      <p className="mt-3 text-sm text-muted">Pick up where the production left off.</p>

      <div className="mt-8">
        <LoginForm
          demoEmail={demoReady ? DEMO_EMAIL : undefined}
          demoPassword={demoReady ? DEMO_PASSWORD : undefined}
        />
      </div>
    </div>
  );
}
