import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Camera, Check, MapPin, Trash2, User } from "lucide-react";
import { deleteShotAction, setShootStatusAction, toggleShotAction } from "@/app/actions";
import { PriorityChip, ShootStatusChip } from "@/components/chips";
import { Progress } from "@/components/progress";
import { ShotForm } from "@/components/shot-form";
import { SubmitButton } from "@/components/submit-button";
import { requireUser } from "@/lib/auth";
import { getShoot, getShots } from "@/lib/data";
import { formatDate, formatMoney, formatTimeRange } from "@/lib/format";
import type { Shot } from "@/lib/types";

export const metadata: Metadata = { title: "Shoot — Storyflow" };

function Detail({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "sm:col-span-2 lg:col-span-3" : ""}>
      <p className="text-[10px] uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ivory/90">{children}</p>
    </div>
  );
}

function ShotRow({ shot, shootId }: { shot: Shot; shootId: number }) {
  const done = shot.status === "done";

  return (
    <li className="flex items-start gap-3 rounded-xl border border-line/60 bg-surface px-3.5 py-3.5 sm:px-4">
      <form action={toggleShotAction.bind(null, shot.id, shootId)} className="pt-0.5">
        <button
          type="submit"
          aria-label={done ? `Mark "${shot.name}" as to capture` : `Mark "${shot.name}" as captured`}
          aria-pressed={done}
          className={`grid h-7 w-7 place-items-center rounded-md border transition ${
            done
              ? "border-brass bg-brass text-ink"
              : "border-line bg-ink/60 text-transparent hover:border-brass/50"
          }`}
        >
          <Check size={15} strokeWidth={3} />
        </button>
      </form>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className={`text-sm font-medium ${done ? "text-muted line-through" : "text-ivory"}`}>
            {shot.name}
          </span>
          <PriorityChip priority={shot.priority} />
        </div>

        {shot.description ? (
          <p className={`mt-1 text-xs leading-relaxed ${done ? "text-muted/60" : "text-muted"}`}>
            {shot.description}
          </p>
        ) : null}

        {(shot.location || shot.assigned_to || shot.equipment) && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {shot.location ? (
              <span className="chip">
                <MapPin size={11} /> {shot.location}
              </span>
            ) : null}
            {shot.assigned_to ? (
              <span className="chip">
                <User size={11} /> {shot.assigned_to}
              </span>
            ) : null}
            {shot.equipment ? (
              <span className="chip">
                <Camera size={11} /> {shot.equipment}
              </span>
            ) : null}
          </div>
        )}
      </div>

      <form action={deleteShotAction.bind(null, shot.id, shootId)} className="pt-0.5">
        <button
          type="submit"
          aria-label={`Delete shot "${shot.name}"`}
          className="grid h-7 w-7 place-items-center rounded-md text-muted/60 transition hover:bg-danger/10 hover:text-danger"
        >
          <Trash2 size={14} />
        </button>
      </form>
    </li>
  );
}

export default async function ShootPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const shootId = Number(id);
  if (!Number.isInteger(shootId)) notFound();

  const shoot = getShoot(user.id, shootId);
  if (!shoot) notFound();

  const shots = getShots(user.id, shoot.id);
  const done = shots.filter((shot) => shot.status === "done").length;
  const pct = shots.length > 0 ? Math.round((done / shots.length) * 100) : 0;
  const time = formatTimeRange(shoot.start_time, shoot.end_time);
  const budget = formatMoney(shoot.budget_cents);

  return (
    <div className="space-y-8">
      <Link
        href={`/projects/${shoot.project_id}`}
        className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-ivory"
      >
        ← {shoot.project_title}
      </Link>

      <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow">
            {formatDate(shoot.shoot_date, { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="mt-3 font-display text-4xl tracking-tight sm:text-5xl">{shoot.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <ShootStatusChip status={shoot.status} />
            {time ? <span className="chip">{time}</span> : null}
            {shoot.location ? (
              <span className="chip">
                <MapPin size={11} /> {shoot.location}
              </span>
            ) : null}
            {budget ? <span className="chip">{budget}</span> : null}
          </div>
        </div>

        <form
          action={setShootStatusAction.bind(null, shoot.id)}
          className="flex items-center gap-2 self-start"
        >
          <label htmlFor="shoot-status" className="sr-only">
            Shoot status
          </label>
          <select
            id="shoot-status"
            name="status"
            defaultValue={shoot.status}
            className="input w-auto py-2 text-xs capitalize"
          >
            <option value="planned">Planned</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <SubmitButton className="btn-ghost px-3 py-2 text-xs">Save</SubmitButton>
        </form>
      </header>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-lg tracking-tight">Brief</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Detail label="Date">
            {formatDate(shoot.shoot_date, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </Detail>
          {time ? <Detail label="Call time">{time}</Detail> : null}
          {shoot.location ? <Detail label="Location">{shoot.location}</Detail> : null}
          {shoot.participants ? <Detail label="Participants">{shoot.participants}</Detail> : null}
          {budget ? <Detail label="Budget">{budget}</Detail> : null}
          {shoot.deliverables ? <Detail label="Deliverables">{shoot.deliverables}</Detail> : null}
          {shoot.description ? <Detail label="Description" wide>{shoot.description}</Detail> : null}
          {shoot.creative_direction ? (
            <Detail label="Creative direction" wide>
              {shoot.creative_direction}
            </Detail>
          ) : null}
          {shoot.notes ? <Detail label="Production notes" wide>{shoot.notes}</Detail> : null}
          {!shoot.location && !shoot.deliverables && !shoot.creative_direction && !shoot.description && !shoot.notes ? (
            <p className="text-sm text-muted sm:col-span-2 lg:col-span-3">
              No brief details yet. Edit the shoot plan to add direction, deliverables and notes.
            </p>
          ) : null}
        </div>
      </section>

      <section className="space-y-5">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl tracking-tight">Shot list</h2>
              <p className="mt-1 text-xs text-muted">
                {done} of {shots.length} captured · tap a frame to check it off on set.
              </p>
            </div>
            <span className="font-display text-3xl text-brass-soft">{pct}%</span>
          </div>
          <div className="mt-3">
            <Progress done={done} total={shots.length} />
          </div>
        </div>

        <ShotForm shootId={shoot.id} />

        {shots.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-12 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-line bg-raised text-muted">
              <Camera size={18} />
            </span>
            <h3 className="mt-4 font-display text-xl tracking-tight">No shots yet</h3>
            <p className="mt-2 max-w-xs text-sm text-muted">
              Add the frames you need to capture. This list is the checklist you run on set.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {shots.map((shot) => (
              <ShotRow key={shot.id} shot={shot} shootId={shoot.id} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
