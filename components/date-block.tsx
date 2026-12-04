import { formatDate } from "@/lib/format";

export function DateBlock({ date }: { date: string }) {
  return (
    <span className="flex w-12 shrink-0 flex-col items-center rounded-lg border border-line/80 bg-ink/50 py-2">
      <span className="text-[10px] uppercase tracking-[0.14em] text-brass">
        {formatDate(date, { month: "short" })}
      </span>
      <span className="font-display text-lg leading-tight">{formatDate(date, { day: "numeric" })}</span>
    </span>
  );
}
