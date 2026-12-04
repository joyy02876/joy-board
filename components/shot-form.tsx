"use client";

import { useActionState, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { addShotAction, type FormState } from "@/app/actions";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";

const INITIAL = {
  name: "",
  description: "",
  priority: "normal",
  location: "",
  assigned_to: "",
  equipment: "",
};

export function ShotForm({ shootId }: { shootId: number }) {
  const [fields, setFields] = useState(INITIAL);
  const [open, setOpen] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const [state, formAction] = useActionState<FormState, FormData>(
    async (previous, formData) => {
      const result = await addShotAction(previous, formData);
      if (result.ok) {
        setFields(INITIAL);
        requestAnimationFrame(() => nameRef.current?.focus());
      }
      return result;
    },
    {},
  );

  function update(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    setFields((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost">
        <Plus size={15} />
        Add a shot
      </button>
    );
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-display text-lg tracking-tight">Add a shot</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition hover:text-ivory"
          aria-label="Close shot form"
        >
          <X size={15} />
        </button>
      </div>

      <form action={formAction} className="mt-4 space-y-4">
      <input type="hidden" name="shoot_id" value={shootId} />

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
        <div>
          <label htmlFor="shot-name" className="label">
            Shot
          </label>
          <input
            ref={nameRef}
            id="shot-name"
            name="name"
            type="text"
            required
            maxLength={120}
            className="input"
            placeholder="Wide: figure on the ridge"
            value={fields.name}
            onChange={update}
          />
        </div>
        <div>
          <label htmlFor="shot-priority" className="label">
            Priority
          </label>
          <select
            id="shot-priority"
            name="priority"
            className="input"
            value={fields.priority}
            onChange={update}
          >
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="shot-description" className="label">
          Notes for the frame <span className="normal-case tracking-normal text-muted/60">(optional)</span>
        </label>
        <input
          id="shot-description"
          name="description"
          type="text"
          maxLength={500}
          className="input"
          placeholder="35mm, loose framing, wind in the fabric"
          value={fields.description}
          onChange={update}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="shot-location" className="label">
            Location
          </label>
          <input
            id="shot-location"
            name="location"
            type="text"
            maxLength={120}
            className="input"
            placeholder="Cliff ridge"
            value={fields.location}
            onChange={update}
          />
        </div>
        <div>
          <label htmlFor="shot-assigned" className="label">
            Assigned
          </label>
          <input
            id="shot-assigned"
            name="assigned_to"
            type="text"
            maxLength={120}
            className="input"
            placeholder="Joy"
            value={fields.assigned_to}
            onChange={update}
          />
        </div>
        <div>
          <label htmlFor="shot-equipment" className="label">
            Equipment
          </label>
          <input
            id="shot-equipment"
            name="equipment"
            type="text"
            maxLength={120}
            className="input"
            placeholder="35mm f/1.4"
            value={fields.equipment}
            onChange={update}
          />
        </div>
      </div>

      <FormError message={state.error} />

      <SubmitButton icon={<Plus size={15} />}>Add shot</SubmitButton>
      </form>
    </div>
  );
}
