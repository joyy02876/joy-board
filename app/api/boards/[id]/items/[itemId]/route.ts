import { unlink } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api";
import { uploadsDir } from "@/lib/uploads";

export const runtime = "nodejs";

const SURFACE_W = 3000;
const SURFACE_H = 2200;

const patchSchema = z.object({
  x: z.number().finite().min(0).max(SURFACE_W).optional(),
  y: z.number().finite().min(0).max(SURFACE_H).optional(),
  z: z.number().int().min(0).max(2_000_000_000).optional(),
  width: z.number().finite().min(60).max(900).optional(),
  height: z.number().finite().min(60).max(900).optional(),
  text: z.string().max(4000).nullable().optional(),
  color: z.string().max(400).nullable().optional(),
});

type ItemRow = { id: number; upload_id: number | null };

function itemFor(userId: number, boardId: number, itemId: number): ItemRow | null {
  const row = db
    .prepare("SELECT id, upload_id FROM board_items WHERE id = ? AND board_id = ? AND user_id = ?")
    .get(itemId, boardId, userId) as ItemRow | undefined;
  return row ?? null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; itemId: string }> },
) {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "Sign in to edit boards.");

  const { id, itemId: rawItemId } = await params;
  const boardId = Number(id);
  const itemId = Number(rawItemId);
  if (!Number.isInteger(boardId) || !Number.isInteger(itemId)) return jsonError(400, "Invalid item.");
  if (!itemFor(user.id, boardId, itemId)) return jsonError(404, "Item not found.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid request body.");
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Check the request.");

  const entries = Object.entries(parsed.data).filter(([, value]) => value !== undefined);
  if (entries.length === 0) return jsonError(400, "Nothing to update.");

  const sets = entries.map(([key]) => `${key} = ?`).join(", ");
  const values = entries.map(([, value]) => value as string | number | null);

  const result = db
    .prepare(`UPDATE board_items SET ${sets} WHERE id = ? AND board_id = ? AND user_id = ?`)
    .run(...values, itemId, boardId, user.id);
  if (result.changes === 0) return jsonError(404, "Item not found.");

  db.prepare("UPDATE boards SET updated_at = ? WHERE id = ? AND user_id = ?").run(
    new Date().toISOString(),
    boardId,
    user.id,
  );

  return jsonOk({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; itemId: string }> },
) {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "Sign in to edit boards.");

  const { id, itemId: rawItemId } = await params;
  const boardId = Number(id);
  const itemId = Number(rawItemId);
  if (!Number.isInteger(boardId) || !Number.isInteger(itemId)) return jsonError(400, "Invalid item.");

  const item = itemFor(user.id, boardId, itemId);
  if (!item) return jsonError(404, "Item not found.");

  db.prepare("DELETE FROM board_items WHERE id = ? AND user_id = ?").run(itemId, user.id);

  if (item.upload_id) {
    const upload = db
      .prepare("SELECT path FROM uploads WHERE id = ? AND user_id = ?")
      .get(item.upload_id, user.id) as { path: string } | undefined;
    db.prepare("DELETE FROM uploads WHERE id = ? AND user_id = ?").run(item.upload_id, user.id);
    if (upload) {
      await unlink(path.join(uploadsDir(), upload.path)).catch(() => {});
    }
  }

  db.prepare("UPDATE boards SET updated_at = ? WHERE id = ? AND user_id = ?").run(
    new Date().toISOString(),
    boardId,
    user.id,
  );

  return jsonOk({ ok: true });
}
