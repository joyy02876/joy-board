import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden border-r border-line/70 bg-surface/30 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_520px_at_15%_-5%,rgba(200,161,95,0.16),transparent_58%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 top-1/3 h-80 w-80 rounded-full border border-brass/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 top-1/3 h-80 w-80 rounded-full border border-brass/[0.06]"
        />

        <div className="relative">
          <Brand />
        </div>

        <div className="relative">
          <p className="eyebrow">Production workspace</p>
          <h1 className="mt-5 max-w-lg font-display text-6xl leading-[0.95] tracking-tight text-ivory">
            Every production.
            <br />
            <span className="text-brass-soft">One flow.</span>
          </h1>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted">
            Plan the shoot, build the shot list, capture it on set and know exactly what is left
            to deliver.
          </p>
          <div className="mt-10 flex gap-6 text-[11px] uppercase tracking-[0.22em] text-muted/70">
            <span>Plan</span>
            <span>Shoot</span>
            <span>Deliver</span>
          </div>
        </div>

        <p className="relative text-[11px] uppercase tracking-[0.22em] text-muted/50">
          Storyflow · early build
        </p>
      </aside>

      <div className="flex min-h-screen flex-col">
        <div className="px-6 py-5 lg:hidden">
          <Brand compact />
        </div>
        <main className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">{children}</div>
        </main>
        <footer className="px-6 pb-6 text-center text-[10px] uppercase tracking-[0.22em] text-muted/50">
          Storyflow · an early workspace
        </footer>
      </div>
    </div>
  );
}
