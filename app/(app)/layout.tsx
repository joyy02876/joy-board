import { requireUser } from "@/lib/auth";
import { MobileBar } from "@/components/mobile-bar";
import { Sidebar } from "@/components/sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <Sidebar user={user} />
      <div className="flex min-h-screen flex-col">
        <MobileBar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 has-[.board-shell]:max-w-none has-[.board-shell]:p-0 sm:px-8 lg:px-12 lg:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}
