import Link from "next/link";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-brass/40 bg-brass/10 font-display text-lg text-brass">
        S
      </span>
      <span className="leading-tight">
        <span className="block text-[13px] font-semibold tracking-[0.26em] text-ivory">STORYFLOW</span>
        {!compact ? (
          <span className="block text-[10px] uppercase tracking-[0.2em] text-muted/70">
            Production workspace
          </span>
        ) : null}
      </span>
    </Link>
  );
}
