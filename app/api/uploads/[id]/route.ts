import { readFile } from "node:fs/promises";
import path from "node:path";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { uploadsDir } from "@/lib/uploads";

export const runtime = "nodejs";

type UploadRow = { mime: string; path: string };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const uploadId = Number((await params).id);
  if (!Number.isInteger(uploadId) || uploadId <= 0) {
    return new Response("Not found", { status: 404 });
  }

  const row = db
    .prepare("SELECT mime, path FROM uploads WHERE id = ? AND user_id = ?")
    .get(uploadId, user.id) as UploadRow | undefined;
  if (!row) return new Response("Not found", { status: 404 });

  let bytes: Buffer;
  try {
    bytes = await readFile(path.join(uploadsDir(), row.path));
  } catch {
    return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": row.mime,
      "Content-Length": String(bytes.byteLength),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
