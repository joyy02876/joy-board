import { db } from "./db";
import type { BoardItem, BoardStats } from "./types";

export type BoardPreview = { board_id: number; upload_id: number | null; source_url: string | null };

export function getBoards(userId: number): BoardStats[] {
  return db
    .prepare(
      `SELECT b.*, p.title AS project_title,
        (SELECT COUNT(*) FROM board_items i WHERE i.board_id = b.id) AS item_count
       FROM boards b
       LEFT JOIN projects p ON p.id = b.project_id AND p.user_id = b.user_id
       WHERE b.user_id = ?
       ORDER BY b.updated_at DESC, b.id DESC`,
    )
    .all(userId) as unknown as BoardStats[];
}

export function getBoard(userId: number, boardId: number): BoardStats | null {
  const row = db
    .prepare(
      `SELECT b.*, p.title AS project_title,
        (SELECT COUNT(*) FROM board_items i WHERE i.board_id = b.id) AS item_count
       FROM boards b
       LEFT JOIN projects p ON p.id = b.project_id AND p.user_id = b.user_id
       WHERE b.user_id = ? AND b.id = ?`,
    )
    .get(userId, boardId) as unknown as BoardStats | undefined;
  return row ?? null;
}

export function getProjectBoards(userId: number, projectId: number): BoardStats[] {
  return db
    .prepare(
      `SELECT b.*, p.title AS project_title,
        (SELECT COUNT(*) FROM board_items i WHERE i.board_id = b.id) AS item_count
       FROM boards b
       LEFT JOIN projects p ON p.id = b.project_id AND p.user_id = b.user_id
       WHERE b.user_id = ? AND b.project_id = ?
       ORDER BY b.updated_at DESC, b.id DESC`,
    )
    .all(userId, projectId) as unknown as BoardStats[];
}

export function getBoardItems(userId: number, boardId: number): BoardItem[] {
  const rows = db
    .prepare("SELECT * FROM board_items WHERE user_id = ? AND board_id = ? ORDER BY z ASC, id ASC")
    .all(userId, boardId) as unknown as BoardItem[];
  // node:sqlite rows have a null prototype; re-wrap so they can cross into Client Components.
  return rows.map((row) => ({ ...row }));
}

export function getBoardPreviews(userId: number, limitPerBoard = 4): Map<number, BoardPreview[]> {
  const rows = db
    .prepare(
      `SELECT board_id, upload_id, source_url FROM board_items
       WHERE user_id = ? AND kind = 'image'
       ORDER BY board_id ASC, z ASC, id ASC`,
    )
    .all(userId) as unknown as BoardPreview[];

  const grouped = new Map<number, BoardPreview[]>();
  for (const row of rows) {
    const list = grouped.get(row.board_id) ?? [];
    if (list.length < limitPerBoard) list.push(row);
    grouped.set(row.board_id, list);
  }
  return grouped;
}
