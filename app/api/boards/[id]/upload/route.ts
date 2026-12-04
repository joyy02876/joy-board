import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES, uploadsDir } from "@/lib/uploads";
import type { BoardItem } from "@/lib/types";

export const runtime = "nodejs";

const SURFACE_W = 3000;
const SURFACE_H = 2200;

function numberField(value: FormDataEntryValue | null, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.round(Math.min(max, Math.max(min, parsed)));
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "Sign in to upload files.");

  const boardId = Number((await params).id);
  if (!Number.isInteger(boardId) || boardId <= 0) return jsonError(400, "Invalid board.");

  const board = db
    .prepare("SELECT id FROM boards WHERE id = ? AND user_id = ?")
    .get(boardId, user.id);
  if (!board) return jsonError(404, "Board not found.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "Could not read the upload.");
  }

  const file = form.get("file");
  if (!(file instanceof File)) return jsonError(400, "Attach an image file.");

  const extension = ALLOWED_IMAGE_TYPES[file.type];
  if (!extension) {
    return jsonError(415, "Only JPEG, PNG, WebP, GIF or AVIF images can go on a board.");
  }
  if (file.size === 0) return jsonError(400, "That file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) return jsonError(413, "Images must be under 15 MB.");

  const width = numberField(form.get("width"), 80, 900, 320);
  const height = numberField(form.get("height"), 80, 900, 240);
  const x = numberField(form.get("x"), 0, SURFACE_W - width, 80);
  const y = numberField(form.get("y"), 0, SURFACE_H - height, 80);

  const dir = uploadsDir();
  mkdirSync(dir, { recursive: true });
  const stored = `${randomUUID()}${extension}`;
  const absolute = path.join(dir, stored);

  try {
    await writeFile(absolute, Buffer.from(await file.arrayBuffer()));
  } catch {
    return jsonError(500, "Could not store the image. Try again.");
  }

  const now = new Date().toISOString();
  const z = (
    db.prepare("SELECT COALESCE(MAX(z), 0) + 1 AS z FROM board_items WHERE board_id = ?").get(boardId) as {
      z: number;
    }
  ).z;

  try {
    const upload = db
      .prepare(
        "INSERT INTO uploads (user_id, board_id, filename, mime, size, path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .run(user.id, boardId, file.name.slice(0, 160), file.type, file.size, stored, now);
    const item = db
      .prepare(
        `INSERT INTO board_items (user_id, board_id, kind, x, y, width, height, z, text, color, upload_id, source_url, created_at)
         VALUES (?, ?, 'image', ?, ?, ?, ?, ?, NULL, NULL, ?, NULL, ?)`,
      )
      .run(user.id, boardId, x, y, width, height, z, Number(upload.lastInsertRowid), now);

    db.prepare("UPDATE boards SET updated_at = ? WHERE id = ? AND user_id = ?").run(now, boardId, user.id);

    const row = db
      .prepare("SELECT * FROM board_items WHERE id = ?")
      .get(Number(item.lastInsertRowid)) as unknown as BoardItem;

    return jsonOk({ item: row });
  } catch {
    await unlink(absolute).catch(() => {});
    return jsonError(500, "Could not add the image to the board.");
  }
}
