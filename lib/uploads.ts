import path from "node:path";

export function uploadsDir(): string {
  const dbPath = process.env.STORYFLOW_DB ?? path.join(process.cwd(), "data", "storyflow.db");
  const base = dbPath === ":memory:" ? path.join(process.cwd(), "data") : path.dirname(dbPath);
  return path.join(base, "uploads");
}

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};
