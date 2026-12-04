"use server";

import { unlink } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { uploadsDir } from "@/lib/uploads";

export type FormState = { error?: string; ok?: boolean };

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."));

const passwordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(200, "That password is too long.");

const nameField = z.string().trim().min(1, "Enter your name.").max(80, "That name is too long.");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .optional()
    .transform((value) => (value ? value : null));

const registerSchema = z.object({
  name: nameField,
  email: emailField,
  password: passwordField,
});

const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password."),
});

const projectSchema = z.object({
  title: z.string().trim().min(1, "Give the project a title.").max(120, "That title is too long."),
  type: z.enum(["photography", "film", "video", "editorial", "wedding", "commercial", "other"]),
  client_name: optionalText(120),
  description: optionalText(2000),
});

const shootSchema = z.object({
  project_id: z.coerce.number().int().positive(),
  title: z.string().trim().min(1, "Give the shoot a title.").max(120, "That title is too long."),
  shoot_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a shoot date."),
  start_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid start time.")
    .optional()
    .or(z.literal(""))
    .transform((value) => (value ? value : null)),
  end_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid end time.")
    .optional()
    .or(z.literal(""))
    .transform((value) => (value ? value : null)),
  location: optionalText(160),
  participants: optionalText(300),
  description: optionalText(2000),
  creative_direction: optionalText(2000),
  deliverables: optionalText(500),
  budget: z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value) return null;
      const amount = Number(value.replace(/[$,\s]/g, ""));
      return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : null;
    }),
  notes: optionalText(2000),
});

const shotSchema = z.object({
  shoot_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(1, "Give the shot a name.").max(120, "That name is too long."),
  description: optionalText(500),
  priority: z.enum(["low", "normal", "high", "critical"]),
  location: optionalText(120),
  assigned_to: optionalText(120),
  equipment: optionalText(120),
});

const shootStatusSchema = z.enum(["planned", "confirmed", "completed", "cancelled"]);

function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

function now(): string {
  return new Date().toISOString();
}

const recentAttempts = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;

function rateLimited(key: string): boolean {
  const cutoff = Date.now() - WINDOW_MS;
  const attempts = (recentAttempts.get(key) ?? []).filter((time) => time > cutoff);
  if (attempts.length >= MAX_ATTEMPTS) {
    recentAttempts.set(key, attempts);
    return true;
  }
  attempts.push(Date.now());
  recentAttempts.set(key, attempts);
  return false;
}

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  if (rateLimited(`register:${parsed.data.email}`)) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(parsed.data.email);
  if (existing) return { error: "An account with this email already exists." };

  let userId: number;
  try {
    const result = db
      .prepare("INSERT INTO users (email, name, password_hash, created_at) VALUES (?, ?, ?, ?)")
      .run(parsed.data.email, parsed.data.name, hashPassword(parsed.data.password), now());
    userId = Number(result.lastInsertRowid);
  } catch {
    return { error: "An account with this email already exists." };
  }

  await createSession(userId);
  redirect("/dashboard");
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  if (rateLimited(`login:${parsed.data.email}`)) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }

  const user = db
    .prepare("SELECT id, password_hash FROM users WHERE email = ?")
    .get(parsed.data.email) as { id: number; password_hash: string } | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return { error: "Invalid email or password." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

export async function createBoardAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const rawTitle = String(formData.get("title") ?? "").trim();
  const rawProject = String(formData.get("project_id") ?? "").trim();

  let projectId: number | null = null;
  let projectTitle: string | null = null;
  if (rawProject) {
    const project = db
      .prepare("SELECT id, title FROM projects WHERE id = ? AND user_id = ?")
      .get(Number(rawProject), user.id) as { id: number; title: string } | undefined;
    if (project) {
      projectId = project.id;
      projectTitle = project.title;
    }
  }

  const fallback = projectTitle ? `${projectTitle} — moodboard` : "Untitled board";
  const title = (rawTitle || fallback).slice(0, 120);
  const now = new Date().toISOString();
  const result = db
    .prepare("INSERT INTO boards (user_id, project_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
    .run(user.id, projectId, title, now, now);
  const boardId = Number(result.lastInsertRowid);

  revalidatePath("/boards");
  if (projectId) revalidatePath(`/projects/${projectId}`);
  redirect(`/boards/${boardId}`);
}

export async function deleteBoardAction(boardId: number): Promise<void> {
  const user = await requireUser();
  const board = db.prepare("SELECT id FROM boards WHERE id = ? AND user_id = ?").get(boardId, user.id);
  if (!board) redirect("/boards");

  const uploads = db
    .prepare("SELECT path FROM uploads WHERE board_id = ? AND user_id = ?")
    .all(boardId, user.id) as { path: string }[];

  db.prepare("DELETE FROM boards WHERE id = ? AND user_id = ?").run(boardId, user.id);

  for (const upload of uploads) {
    await unlink(path.join(uploadsDir(), upload.path)).catch(() => {});
  }

  revalidatePath("/boards");
  redirect("/boards");
}

export async function createProjectAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = projectSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    type: String(formData.get("type") ?? ""),
    client_name: String(formData.get("client_name") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const result = db
    .prepare(
      "INSERT INTO projects (user_id, title, type, client_name, description, status, created_at) VALUES (?, ?, ?, ?, ?, 'active', ?)",
    )
    .run(user.id, parsed.data.title, parsed.data.type, parsed.data.client_name, parsed.data.description, now());

  revalidatePath("/dashboard");
  revalidatePath("/projects");
  redirect(`/projects/${Number(result.lastInsertRowid)}`);
}

export async function createShootAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = shootSchema.safeParse({
    project_id: String(formData.get("project_id") ?? ""),
    title: String(formData.get("title") ?? ""),
    shoot_date: String(formData.get("shoot_date") ?? ""),
    start_time: String(formData.get("start_time") ?? ""),
    end_time: String(formData.get("end_time") ?? ""),
    location: String(formData.get("location") ?? ""),
    participants: String(formData.get("participants") ?? ""),
    description: String(formData.get("description") ?? ""),
    creative_direction: String(formData.get("creative_direction") ?? ""),
    deliverables: String(formData.get("deliverables") ?? ""),
    budget: String(formData.get("budget") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const project = db
    .prepare("SELECT id FROM projects WHERE id = ? AND user_id = ?")
    .get(parsed.data.project_id, user.id);
  if (!project) return { error: "That project does not exist." };

  const data = parsed.data;
  const result = db
    .prepare(
      `INSERT INTO shoots
        (user_id, project_id, title, shoot_date, start_time, end_time, location, participants,
         description, creative_direction, deliverables, budget_cents, notes, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'planned', ?)`,
    )
    .run(
      user.id,
      data.project_id,
      data.title,
      data.shoot_date,
      data.start_time,
      data.end_time,
      data.location,
      data.participants,
      data.description,
      data.creative_direction,
      data.deliverables,
      data.budget,
      data.notes,
      now(),
    );

  revalidatePath("/dashboard");
  revalidatePath(`/projects/${data.project_id}`);
  redirect(`/shoots/${Number(result.lastInsertRowid)}`);
}

export async function addShotAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = shotSchema.safeParse({
    shoot_id: String(formData.get("shoot_id") ?? ""),
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    priority: String(formData.get("priority") ?? "normal"),
    location: String(formData.get("location") ?? ""),
    assigned_to: String(formData.get("assigned_to") ?? ""),
    equipment: String(formData.get("equipment") ?? ""),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const shoot = db
    .prepare("SELECT id FROM shoots WHERE id = ? AND user_id = ?")
    .get(parsed.data.shoot_id, user.id);
  if (!shoot) return { error: "That shoot does not exist." };

  const next = db
    .prepare("SELECT COALESCE(MAX(position), 0) + 1 AS position FROM shots WHERE shoot_id = ?")
    .get(parsed.data.shoot_id) as { position: number };

  const data = parsed.data;
  db.prepare(
    `INSERT INTO shots
      (user_id, shoot_id, name, description, priority, location, assigned_to, equipment, status, position, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'todo', ?, ?)`,
  ).run(
    user.id,
    data.shoot_id,
    data.name,
    data.description,
    data.priority,
    data.location,
    data.assigned_to,
    data.equipment,
    next.position,
    now(),
  );

  revalidatePath(`/shoots/${data.shoot_id}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function toggleShotAction(shotId: number, shootId: number): Promise<void> {
  const user = await requireUser();
  db.prepare(
    `UPDATE shots
     SET status = CASE WHEN status = 'done' THEN 'todo' ELSE 'done' END
     WHERE id = ? AND shoot_id = ? AND user_id = ?`,
  ).run(shotId, shootId, user.id);

  revalidatePath("/", "layout");
}

export async function deleteShotAction(shotId: number, shootId: number): Promise<void> {
  const user = await requireUser();
  db.prepare("DELETE FROM shots WHERE id = ? AND shoot_id = ? AND user_id = ?").run(shotId, shootId, user.id);
  revalidatePath("/", "layout");
}

export async function setShootStatusAction(shootId: number, formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = shootStatusSchema.safeParse(String(formData.get("status") ?? ""));
  if (!parsed.success) return;

  db.prepare("UPDATE shoots SET status = ? WHERE id = ? AND user_id = ?").run(parsed.data, shootId, user.id);
  revalidatePath("/", "layout");
}
