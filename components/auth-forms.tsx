"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { loginAction, registerAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";

const initialState: FormState = {};

function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

export function LoginForm({ demoEmail, demoPassword }: { demoEmail?: string; demoPassword?: string }) {
  const [state, formAction] = useActionState(loginAction, initialState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <form action={formAction} className="space-y-5">
      {demoEmail && demoPassword ? (
        <button
          type="button"
          onClick={() => {
            setEmail(demoEmail);
            setPassword(demoPassword);
          }}
          className="flex w-full items-center gap-3 rounded-xl border border-brass/25 bg-brass/[0.06] px-3.5 py-3 text-left transition hover:border-brass/45"
        >
          <Sparkles size={16} className="shrink-0 text-brass" />
          <span className="flex-1">
            <span className="block text-xs font-medium text-brass-soft">Try the demo workspace</span>
            <span className="block text-[11px] text-muted">Fills the demo credentials — demonstration content only.</span>
          </span>
          <ArrowRight size={14} className="text-brass/70" />
        </button>
      ) : null}

      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="input"
          placeholder="you@studio.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          placeholder="••••••••"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      <ErrorNote message={state.error} />

      <SubmitButton className="btn-primary w-full">Enter workspace</SubmitButton>

      <p className="text-center text-sm text-muted">
        No workspace yet?{" "}
        <Link href="/register" className="text-brass-soft underline-offset-4 hover:underline">
          Create one
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, initialState);
  const [fields, setFields] = useState({ name: "", email: "", password: "" });

  function update(event: React.ChangeEvent<HTMLInputElement>) {
    setFields((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="name" className="label">
          Your name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          required
          maxLength={80}
          className="input"
          placeholder="Joy Laurent"
          value={fields.name}
          onChange={update}
        />
      </div>

      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="input"
          placeholder="you@studio.com"
          value={fields.email}
          onChange={update}
        />
      </div>

      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="input"
          placeholder="At least 8 characters"
          value={fields.password}
          onChange={update}
        />
      </div>

      <ErrorNote message={state.error} />

      <SubmitButton className="btn-primary w-full">Create the workspace</SubmitButton>

      <p className="text-center text-sm text-muted">
        Already have one?{" "}
        <Link href="/login" className="text-brass-soft underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
