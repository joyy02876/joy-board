import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/components/project-form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "New project — Storyflow" };

export default async function NewProjectPage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-ivory"
      >
        <ArrowLeft size={14} />
        Projects
      </Link>

      <header>
        <p className="eyebrow">New production</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight">Create a project</h1>
        <p className="mt-3 text-sm text-muted">
          Give the work a home. You can plan shoots and shot lists right after.
        </p>
      </header>

      <div className="card p-5 sm:p-7">
        <ProjectForm />
      </div>
    </div>
  );
}
