"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createProjectAction } from "@/app/actions";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";

const PROJECT_TYPES = [
  { value: "photography", label: "Photography" },
  { value: "film", label: "Film" },
  { value: "video", label: "Video" },
  { value: "editorial", label: "Editorial" },
  { value: "wedding", label: "Wedding" },
  { value: "commercial", label: "Commercial" },
  { value: "other", label: "Other" },
];

const INITIAL = {
  title: "",
  type: "photography",
  client_name: "",
  description: "",
};

export function ProjectForm() {
  const [state, formAction] = useActionState(createProjectAction, {});
  const [fields, setFields] = useState(INITIAL);

  function update(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    setFields((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="title" className="label">
          Project title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          maxLength={120}
          autoFocus
          className="input"
          placeholder="Coastal editorial — autumn story"
          value={fields.title}
          onChange={update}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="type" className="label">
            Project type
          </label>
          <select id="type" name="type" className="input" value={fields.type} onChange={update}>
            {PROJECT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="client_name" className="label">
            Client <span className="normal-case tracking-normal text-muted/60">(optional)</span>
          </label>
          <input
            id="client_name"
            name="client_name"
            type="text"
            maxLength={120}
            className="input"
            placeholder="Atelier Nord"
            value={fields.client_name}
            onChange={update}
          />
        </div>
      </div>

      <div>
        <label htmlFor="description" className="label">
          Description <span className="normal-case tracking-normal text-muted/60">(optional)</span>
        </label>
        <textarea
          id="description"
          name="description"
          maxLength={2000}
          className="input"
          placeholder="What is this body of work about? Mood, references, scope, what success looks like."
          value={fields.description}
          onChange={update}
        />
      </div>

      <FormError message={state.error} />

      <div className="flex items-center gap-3 pt-1">
        <SubmitButton>Create project</SubmitButton>
        <Link href="/projects" className="btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
