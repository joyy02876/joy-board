import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/actions";
import type { User } from "@/lib/types";
import { Brand } from "./brand";
import { Nav } from "./nav";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Sidebar({ user }: { user: User }) {
  return (
    <aside className="sticky top-0 hidden h-screen flex-col border-r border-line/70 bg-surface/40 px-4 py-6 lg:flex">
      <Brand />

      <div className="mt-10 flex-1">
        <p className="px-3 pb-3 text-[10px] uppercase tracking-[0.22em] text-muted/60">Workspace</p>
        <Nav />
      </div>

      <div className="rounded-xl border border-line/70 bg-raised/50 p-3">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brass/15 font-display text-sm text-brass-soft">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-ivory">{user.name}</p>
            <p className="truncate text-[11px] text-muted">{user.email}</p>
          </div>
        </div>
        <form action={logoutAction} className="mt-3">
          <button className="flex w-full items-center justify-center gap-2 rounded-lg border border-line px-3 py-2 text-xs text-muted transition hover:border-danger/40 hover:text-danger">
            <LogOut size={13} />
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
