import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api";

export const runtime = "nodejs";

const renameSchema = z.object({
  title: z.string().trim().min(1, "Give the board a title.").max(120, "That title is too long."),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "Sign in to edit boards.");

  const boardId = Number((await params).id);
  if (!Number.isInteger(boardId) || boardId <= 0) return jsonError(400, "Invalid board.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid request body.");
  }

  const parsed = renameSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Check the title.");

  const result = db
    .prepare("UPDATE boards SET title = ?, updated_at = ? WHERE id = ? AND user_id = ?")
    .run(parsed.data.title, new Date().toISOString(), boardId, user.id);
  if (result.changes === 0) return jsonError(404, "Board not found.");

  revalidatePath("/boards");
  revalidatePath(`/boards/${boardId}`);

  return jsonOk({ id: boardId, title: parsed.data.title });
}
