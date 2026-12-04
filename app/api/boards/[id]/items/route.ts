import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api";
import type { BoardItem } from "@/lib/types";

export const runtime = "nodejs";

const SURFACE_W = 3000;
const SURFACE_H = 2200;

const createSchema = z.object({
  kind: z.enum(["note", "image_url", "palette"]),
  x: z.number().finite().min(0).max(SURFACE_W).optional(),
  y: z.number().finite().min(0).max(SURFACE_H).optional(),
  url: z.string().trim().max(2000).optional(),
  text: z.string().max(4000).optional(),
});

const PALETTE_DEFAULT = ["#c8a15f", "#e7d3a8", "#4a4238", "#152025"];

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "Sign in to edit boards.");

  const boardId = Number((await params).id);
  if (!Number.isInteger(boardId) || boardId <= 0) return jsonError(400, "Invalid board.");

  const board = db
    .prepare("SELECT id FROM boards WHERE id = ? AND user_id = ?")
    .get(boardId, user.id);
  if (!board) return jsonError(404, "Board not found.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid request body.");
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Check the request.");

  const data = parsed.data;
  const size =
    data.kind === "note"
      ? { width: 260, height: 200 }
      : data.kind === "palette"
        ? { width: 240, height: 150 }
        : { width: 320, height: 240 };

  let sourceUrl: string | null = null;
  if (data.kind === "image_url") {
    let url: URL;
    try {
      url = new URL(data.url ?? "");
    } catch {
      return jsonError(400, "Enter a full image URL starting with http:// or https://");
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return jsonError(400, "Image URLs must start with http:// or https://");
    }
    sourceUrl = url.toString();
  }

  const x = Math.round(Math.min(SURFACE_W - size.width, Math.max(0, data.x ?? 120)));
  const y = Math.round(Math.min(SURFACE_H - size.height, Math.max(0, data.y ?? 120)));
  const now = new Date().toISOString();
  const z = (
    db.prepare("SELECT COALESCE(MAX(z), 0) + 1 AS z FROM board_items WHERE board_id = ?").get(boardId) as {
      z: number;
    }
  ).z;

  const color =
    data.kind === "note" ? "amber" : data.kind === "palette" ? JSON.stringify(PALETTE_DEFAULT) : null;
  const text = data.kind === "note" ? (data.text ?? "").slice(0, 4000) : null;

  const result = db
    .prepare(
      `INSERT INTO board_items (user_id, board_id, kind, x, y, width, height, z, text, color, upload_id, source_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
    )
    .run(user.id, boardId, data.kind, x, y, size.width, size.height, z, text, color, sourceUrl, now);

  db.prepare("UPDATE boards SET updated_at = ? WHERE id = ? AND user_id = ?").run(now, boardId, user.id);

  const row = db
    .prepare("SELECT * FROM board_items WHERE id = ?")
    .get(Number(result.lastInsertRowid)) as unknown as BoardItem;

  return jsonOk({ item: row });
}
