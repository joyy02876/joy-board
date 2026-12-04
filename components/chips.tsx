const priorityStyles: Record<string, string> = {
  critical: "border-danger/30 bg-danger/10 text-danger",
  high: "border-brass/35 bg-brass/10 text-brass-soft",
  normal: "",
  low: "text-muted",
};

export function PriorityChip({ priority }: { priority: string }) {
  if (priority === "normal") return null;
  return (
    <span className={`chip capitalize ${priorityStyles[priority] ?? ""}`}>{priority}</span>
  );
}

const statusStyles: Record<string, string> = {
  planned: "",
  confirmed: "border-brass/30 bg-brass/10 text-brass-soft",
  completed: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300/90",
  cancelled: "border-danger/25 bg-danger/10 text-danger",
};

export function ShootStatusChip({ status }: { status: string }) {
  return <span className={`chip capitalize ${statusStyles[status] ?? ""}`}>{status}</span>;
}
