import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FolderOpen, Plus } from "lucide-react";
import { Progress } from "@/components/progress";
import { requireUser } from "@/lib/auth";
import { getProjects } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Projects — Storyflow" };

export default async function ProjectsPage() {
  const user = await requireUser();
  const projects = getProjects(user.id);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1 className="mt-3 font-display text-4xl tracking-tight sm:text-5xl">Projects</h1>
          <p className="mt-3 text-sm text-muted">
            {projects.length === 0
              ? "Each project holds its shoots, shot lists and production notes."
              : `${projects.length} ${projects.length === 1 ? "production" : "productions"} in your workspace.`}
          </p>
        </div>
        <Link href="/projects/new" className="btn-primary shrink-0 self-start sm:self-auto">
          <Plus size={16} />
          New project
        </Link>
      </header>

      {projects.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-raised text-muted">
            <FolderOpen size={20} />
          </span>
          <h2 className="mt-5 font-display text-2xl tracking-tight">No projects yet</h2>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Start with one body of work — a client shoot, an editorial, a film. Everything else
            hangs off it.
          </p>
          <Link href="/projects/new" className="btn-primary mt-6">
            Create a project
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="card card-hover flex h-full flex-col p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="chip capitalize">{project.type}</span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-muted/80">
                  {project.status}
                </span>
              </div>

              <h2 className="mt-4 font-display text-2xl leading-tight tracking-tight">{project.title}</h2>
              <p className="mt-1.5 text-xs text-muted">
                {project.client_name ?? "No client"} · {project.shoot_count}{" "}
                {project.shoot_count === 1 ? "shoot" : "shoots"}
              </p>

              {project.description ? (
                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">{project.description}</p>
              ) : null}

              <div className="mt-auto pt-6">
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span>Shots captured</span>
                  <span>
                    {project.shot_done}/{project.shot_total}
                  </span>
                </div>
                <div className="mt-2">
                  <Progress done={project.shot_done} total={project.shot_total} />
                </div>
                <p className="mt-3 text-[11px] text-muted/80">
                  {project.next_shoot
                    ? `Next shoot · ${formatDate(project.next_shoot, { weekday: "short", month: "short", day: "numeric" })}`
                    : "No shoot scheduled"}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
