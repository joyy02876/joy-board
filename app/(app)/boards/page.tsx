import type { Metadata } from "next";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { BoardForm } from "@/components/board-form";
import { requireUser } from "@/lib/auth";
import { getBoardPreviews, getBoards } from "@/lib/boards";
import { getProjects } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Boards — Storyflow" };

export default async function BoardsPage() {
  const user = await requireUser();
  const boards = getBoards(user.id);
  const previews = getBoardPreviews(user.id);
  const projects = getProjects(user.id).map((project) => ({ id: project.id, title: project.title }));

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1 className="mt-3 font-display text-4xl tracking-tight sm:text-5xl">Boards</h1>
          <p className="mt-3 max-w-xl text-sm text-muted">
            Freeform moodboards for references, notes and direction. Drag images straight onto the
            canvas and arrange everything by hand.
          </p>
        </div>
        <BoardForm projects={projects} defaultOpen={boards.length === 0} />
      </header>

      {boards.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-raised text-muted">
            <LayoutGrid size={20} />
          </span>
          <h2 className="mt-5 font-display text-2xl tracking-tight">No boards yet</h2>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Build a visual space for a shoot — references, palette, tone. Everything is drag-and-drop.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {boards.map((board) => {
            const tiles = previews.get(board.id) ?? [];
            return (
              <Link
                key={board.id}
                href={`/boards/${board.id}`}
                className="card card-hover group block overflow-hidden"
              >
                <div className="relative grid aspect-[16/9] grid-cols-2 grid-rows-2 gap-px bg-line/60">
                  {[0, 1, 2, 3].map((index) => {
                    const preview = tiles[index];
                    if (!preview) {
                      return (
                        <div
                          key={index}
                          className="bg-[radial-gradient(120%_120%_at_20%_0%,rgba(200,161,95,0.10),rgba(12,12,14,0.9))]"
                        />
                      );
                    }
                    const src = preview.upload_id
                      ? `/api/uploads/${preview.upload_id}`
                      : (preview.source_url ?? "");
                    return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={index}
                        src={src}
                        alt=""
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    );
                  })}
                  {tiles.length === 0 ? (
                    <span className="pointer-events-none absolute inset-0 grid place-items-center text-brass/40">
                      <LayoutGrid size={28} />
                    </span>
                  ) : null}
                </div>

                <div className="p-5">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-muted/80">
                    {board.item_count} {board.item_count === 1 ? "item" : "items"} · Updated{" "}
                    {formatDate(board.updated_at, { month: "short", day: "numeric" })}
                  </p>
                  <h2 className="mt-2 truncate font-display text-2xl leading-tight tracking-tight">
                    {board.title}
                  </h2>
                  <p className="mt-1 truncate text-xs text-muted">
                    {board.project_title ?? "No project"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
