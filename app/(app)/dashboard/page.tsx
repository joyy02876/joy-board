import { ArrowRight, LayoutGrid, Plus } from "lucide-react";
import Link from "next/link";
import { Progress } from "@/components/progress";
import { requireUser } from "@/lib/auth";
import { getDashboardCounts, getProjects, getUpcomingShoots } from "@/lib/data";
import { formatDate, formatTimeRange, formatToday, greeting } from "@/lib/format";

export default async function DashboardPage() {
  const user = await requireUser();
  const counts = getDashboardCounts(user.id);
  const projects = getProjects(user.id);
  const upcoming = getUpcomingShoots(user.id, 4);
  const firstName = user.name.split(/\s+/)[0];

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">{formatToday()}</p>
          <h1 className="mt-3 font-display text-4xl tracking-tight sm:text-5xl">
            {greeting()}, {firstName}.
          </h1>
          <p className="mt-3 max-w-xl text-sm text-muted">
            Here is what is moving across your productions right now.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
          <Link href="/boards" className="btn-ghost">
            <LayoutGrid size={16} />
            Boards
          </Link>
          <Link href="/projects/new" className="btn-primary">
            <Plus size={16} />
            New project
          </Link>
        </div>
      </header>

      {projects.length === 0 ? (
        <section className="card relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_300px_at_90%_0%,rgba(200,161,95,0.12),transparent_60%)]"
          />
          <div className="relative">
            <p className="eyebrow">Start here</p>
            <h2 className="mt-3 font-display text-2xl tracking-tight">Your first production, in three steps</h2>
            <ol className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                ["01", "Create a project", "The container for one body of work — a client, a story, a campaign."],
                ["02", "Plan a shoot", "Date, location, crew, deliverables and budget in one place."],
                ["03", "Build the shot list", "A checklist you actually run from your phone on set."],
              ].map(([step, title, copy]) => (
                <li key={step} className="rounded-xl border border-line/70 bg-ink/40 p-4">
                  <span className="font-display text-sm text-brass">{step}</span>
                  <p className="mt-2 text-sm font-medium text-ivory">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{copy}</p>
                </li>
              ))}
            </ol>
            <Link href="/projects/new" className="btn-primary mt-6">
              Create your first project
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Active projects" value={counts.active_projects} hint="In production" />
        <StatCard label="Upcoming shoots" value={counts.upcoming_shoots} hint="From today onward" />
        <StatCard label="Shots to capture" value={counts.pending_shots} hint={`${counts.completed_shots} already captured`} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl tracking-tight">Next on set</h2>
            <Link href="/projects" className="text-xs text-muted underline-offset-4 hover:text-brass-soft hover:underline">
              All projects
            </Link>
          </div>

          {upcoming.length === 0 ? (
            <p className="mt-6 text-sm text-muted">
              No upcoming shoots scheduled.{" "}
              <Link href="/projects" className="text-brass-soft underline-offset-4 hover:underline">
                Open a project
              </Link>{" "}
              to plan one.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line/60">
              {upcoming.map((shoot) => {
                const time = formatTimeRange(shoot.start_time, shoot.end_time);
                return (
                  <li key={shoot.id}>
                    <Link href={`/shoots/${shoot.id}`} className="timeline-row -mx-1">
                      <span className="flex w-12 shrink-0 flex-col items-center rounded-lg border border-line/80 bg-ink/50 py-2">
                        <span className="text-[10px] uppercase tracking-[0.14em] text-brass">
                          {formatDate(shoot.shoot_date, { month: "short" })}
                        </span>
                        <span className="font-display text-lg leading-tight">
                          {formatDate(shoot.shoot_date, { day: "numeric" })}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ivory">{shoot.title}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted">
                          {shoot.project_title}
                          {shoot.location ? ` · ${shoot.location}` : ""}
                          {time ? ` · ${time}` : ""}
                        </span>
                      </span>
                      <span className="hidden shrink-0 text-xs text-muted sm:block">
                        {shoot.shot_done}/{shoot.shot_total} shots
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-xl tracking-tight">Active projects</h2>

          {projects.length === 0 ? (
            <p className="mt-6 text-sm text-muted">Projects you create will show up here.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {projects.slice(0, 4).map((project) => (
                <li key={project.id}>
                  <Link href={`/projects/${project.id}`} className="group block">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-sm font-medium text-ivory group-hover:text-brass-soft">
                        {project.title}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted">
                        {project.shot_done}/{project.shot_total}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted">
                      {project.client_name ?? "No client"} · {project.shoot_count}{" "}
                      {project.shoot_count === 1 ? "shoot" : "shoots"}
                    </p>
                    <div className="mt-2.5">
                      <Progress done={project.shot_done} total={project.shot_total} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="card p-5">
      <p className="text-[11px] uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-3 font-display text-4xl leading-none tracking-tight">{value}</p>
      <p className="mt-2 text-xs text-muted/80">{hint}</p>
    </div>
  );
}
