"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { createBoardAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";

export function BoardForm({
  projects,
  defaultOpen = false,
}: {
  projects: { id: number; title: string }[];
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-primary shrink-0 self-start sm:self-auto">
        <Plus size={16} />
        New board
      </button>
    );
  }

  return (
    <form action={createBoardAction} className="card w-full self-start p-4 sm:max-w-sm sm:self-auto">
      <div className="flex items-center justify-between">
        <p className="eyebrow">New board</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="text-muted transition hover:text-ivory"
        >
          <X size={16} />
        </button>
      </div>

      <label htmlFor="board-title" className="label mt-4">
        Title
      </label>
      <input
        id="board-title"
        name="title"
        required
        maxLength={120}
        autoFocus
        placeholder="Coastal editorial — moodboard"
        className="input"
      />

      {projects.length > 0 ? (
        <>
          <label htmlFor="board-project" className="label mt-4">
            Project <span className="normal-case tracking-normal text-muted/60">(optional)</span>
          </label>
          <select id="board-project" name="project_id" className="input" defaultValue="">
            <option value="">No project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>
        </>
      ) : null}

      <div className="mt-4 flex items-center gap-2">
        <SubmitButton>Create board</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
          Cancel
        </button>
      </div>
    </form>
  );
}
