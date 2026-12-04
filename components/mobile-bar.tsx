import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/actions";
import { Brand } from "./brand";
import { Nav } from "./nav";

export function MobileBar() {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line/70 bg-ink/85 px-4 py-3 backdrop-blur lg:hidden">
      <Brand compact />
      <div className="flex items-center gap-1.5">
        <Nav variant="mobile" />
        <form action={logoutAction}>
          <button
            aria-label="Sign out"
            className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted transition hover:border-danger/40 hover:text-danger"
          >
            <LogOut size={15} />
          </button>
        </form>
      </div>
    </header>
  );
}
