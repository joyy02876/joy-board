"use client";

import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  className = "btn-primary",
  pendingLabel,
  icon,
}: {
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
  icon?: React.ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? <Loader2 size={16} className="animate-spin" /> : icon}
      {pending ? (pendingLabel ?? "Working…") : children}
    </button>
  );
}
