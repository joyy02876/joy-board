"use client";

import { useActionState, useState } from "react";
import { Plus, X } from "lucide-react";
import { createShootAction } from "@/app/actions";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";

const INITIAL = {
  title: "",
  shoot_date: "",
  start_time: "",
  end_time: "",
  location: "",
  participants: "",
  description: "",
  creative_direction: "",
  deliverables: "",
  budget: "",
  notes: "",
};

export function ShootForm({ projectId, defaultOpen = false }: { projectId: number; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [state, formAction] = useActionState(createShootAction, {});
  const [fields, setFields] = useState(INITIAL);
  const today = new Date().toISOString().slice(0, 10);

  function update(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    setFields((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost">
        <Plus size={15} />
        Plan a shoot
      </button>
    );
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-xl tracking-tight">Plan a shoot</h3>
          <p className="mt-1 text-xs text-muted">Logistics, direction and budget for a day on set.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition hover:text-ivory"
          aria-label="Close shoot form"
        >
          <X size={15} />
        </button>
      </div>

      <form action={formAction} className="mt-6 space-y-5">
        <input type="hidden" name="project_id" value={projectId} />

        <div>
          <label htmlFor="shoot-title" className="label">
            Shoot title
          </label>
          <input
            id="shoot-title"
            name="title"
            type="text"
            required
            maxLength={120}
            className="input"
            placeholder="Golden hour at the cliffs"
            value={fields.title}
            onChange={update}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="shoot-date" className="label">
              Date
            </label>
            <input
              id="shoot-date"
              name="shoot_date"
              type="date"
              required
              min={today}
              className="input"
              value={fields.shoot_date}
              onChange={update}
            />
          </div>
          <div>
            <label htmlFor="start-time" className="label">
              Start
            </label>
            <input
              id="start-time"
              name="start_time"
              type="time"
              step={900}
              className="input"
              value={fields.start_time}
              onChange={update}
            />
          </div>
          <div>
            <label htmlFor="end-time" className="label">
              End
            </label>
            <input
              id="end-time"
              name="end_time"
              type="time"
              step={900}
              className="input"
              value={fields.end_time}
              onChange={update}
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="location" className="label">
              Location
            </label>
            <input
              id="location"
              name="location"
              type="text"
              maxLength={160}
              className="input"
              placeholder="Pointe de la Torche, Brittany"
              value={fields.location}
              onChange={update}
            />
          </div>
          <div>
            <label htmlFor="participants" className="label">
              Participants
            </label>
            <input
              id="participants"
              name="participants"
              type="text"
              maxLength={300}
              className="input"
              placeholder="Joy (photographer), Maëlle (model)"
              value={fields.participants}
              onChange={update}
            />
          </div>
        </div>

        <div>
          <label htmlFor="creative_direction" className="label">
            Creative direction
          </label>
          <textarea
            id="creative_direction"
            name="creative_direction"
            maxLength={2000}
            className="input"
            placeholder="Tone, references, light, palette — the brief in a few lines."
            value={fields.creative_direction}
            onChange={update}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="deliverables" className="label">
              Deliverables
            </label>
            <input
              id="deliverables"
              name="deliverables"
              type="text"
              maxLength={500}
              className="input"
              placeholder="12 retouched stills · 1 hero vertical"
              value={fields.deliverables}
              onChange={update}
            />
          </div>
          <div>
            <label htmlFor="budget" className="label">
              Budget (USD)
            </label>
            <input
              id="budget"
              name="budget"
              type="number"
              min={0}
              step="0.01"
              className="input"
              placeholder="850"
              value={fields.budget}
              onChange={update}
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="shoot-description" className="label">
              Description
            </label>
            <textarea
              id="shoot-description"
              name="description"
              maxLength={2000}
              className="input"
              placeholder="What are we shooting and why?"
              value={fields.description}
              onChange={update}
            />
          </div>
          <div>
            <label htmlFor="notes" className="label">
              Production notes
            </label>
            <textarea
              id="notes"
              name="notes"
              maxLength={2000}
              className="input"
              placeholder="Tides, permits, parking, backup plans."
              value={fields.notes}
              onChange={update}
            />
          </div>
        </div>

        <FormError message={state.error} />

        <div className="flex items-center gap-3 pt-1">
          <SubmitButton>Create shoot</SubmitButton>
          <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
