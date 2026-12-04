import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Camera } from "lucide-react";
import { ShootStatusChip } from "@/components/chips";
import { DateBlock } from "@/components/date-block";
import { Progress } from "@/components/progress";
import { ShootForm } from "@/components/shoot-form";
import { requireUser } from "@/lib/auth";
import { getProject, getProjectShoots } from "@/lib/data";
import { formatDate, formatMoney, formatTimeRange } from "@/lib/format";

export const metadata: Metadata = { title: "Project — Storyflow" };

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const projectId = Number(id);
  if (!Number.isInteger(projectId)) notFound();

  const project = getProject(user.id, projectId);
  if (!project) notFound();

  const shoots = getProjectShoots(user.id, project.id);

  return (
    <div className="space-y-8">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-ivory"
      >
        <ArrowLeft size={14} />
        Projects
      </Link>

      <header>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip capitalize">{project.type}</span>
          <span className="chip capitalize">{project.status}</span>
          {project.client_name ? <span className="chip">{project.client_name}</span> : null}
        </div>
        <h1 className="mt-4 font-display text-4xl tracking-tight sm:text-5xl">{project.title}</h1>
        {project.description ? (
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">{project.description}</p>
        ) : null}
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Shoots</p>
          <p className="mt-2 font-display text-2xl">{project.shoot_count}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Shots captured</p>
          <p className="mt-2 font-display text-2xl">
            {project.shot_done}
            <span className="text-base text-muted">/{project.shot_total}</span>
          </p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Next shoot</p>
          <p className="mt-2 font-display text-2xl">
            {project.next_shoot
              ? formatDate(project.next_shoot, { month: "short", day: "numeric" })
              : "—"}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl tracking-tight">Shoots</h2>
            <p className="mt-1 text-xs text-muted">
              Every shoot carries its own brief, budget and shot list.
            </p>
          </div>
          <ShootForm projectId={project.id} defaultOpen={shoots.length === 0} />
        </div>

        {shoots.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-12 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-line bg-raised text-muted">
              <CalendarDays size={18} />
            </span>
            <h3 className="mt-4 font-display text-xl tracking-tight">No shoots yet</h3>
            <p className="mt-2 max-w-xs text-sm text-muted">
              Plan the first day on set — date, location, crew and deliverables.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {shoots.map((shoot) => {
              const time = formatTimeRange(shoot.start_time, shoot.end_time);
              const budget = formatMoney(shoot.budget_cents);
              return (
                <li key={shoot.id}>
                  <Link href={`/shoots/${shoot.id}`} className="card card-hover block p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-4">
                        <DateBlock date={shoot.shoot_date} />
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-xl leading-tight tracking-tight">
                            {shoot.title}
                          </h3>
                          <p className="mt-1 truncate text-xs text-muted">
                            {time ?? "Time TBC"} · {shoot.location ?? "Location TBC"}
                            {budget ? ` · ${budget}` : ""}
                          </p>
                        </div>
                      </div>
                      <ShootStatusChip status={shoot.status} />
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex-1">
                        <Progress done={shoot.shot_done} total={shoot.shot_total} />
                      </div>
                      <span className="flex items-center gap-1.5 text-[11px] text-muted">
                        <Camera size={12} />
                        {shoot.shot_done}/{shoot.shot_total}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
