import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BoardCanvas } from "@/components/board-canvas";
import { requireUser } from "@/lib/auth";
import { getBoard, getBoardItems } from "@/lib/boards";

export const metadata: Metadata = { title: "Board — Storyflow" };

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const boardId = Number(id);
  if (!Number.isInteger(boardId) || boardId <= 0) notFound();

  const board = getBoard(user.id, boardId);
  if (!board) notFound();

  const items = getBoardItems(user.id, board.id);

  return (
    <div className="board-shell h-[calc(100dvh-61px)] w-full overflow-hidden lg:h-dvh">
      <BoardCanvas
        board={{
          id: board.id,
          title: board.title,
          project_id: board.project_id,
          project_title: board.project_title,
        }}
        initialItems={items}
      />
    </div>
  );
}
