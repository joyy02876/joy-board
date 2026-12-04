import { randomUUID } from "node:crypto";
import { copyFileSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { db } from "../lib/db";
import { hashPassword } from "../lib/password";
import { uploadsDir } from "../lib/uploads";

const DEMO_EMAIL = "demo@storyflow.local";
const DEMO_PASSWORD = "storyflow-demo";
const COASTAL_TITLE = "DEMO — Coastal Editorial";
const BOARD_TITLE = "DEMO — Coastal Editorial moodboard";

function dateInDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function seedWorkspace(): number {
  const now = new Date().toISOString();

  db.exec("BEGIN");
  try {
    const user = db
      .prepare("INSERT INTO users (email, name, password_hash, created_at) VALUES (?, ?, ?, ?)")
      .run(DEMO_EMAIL, "Joy Laurent", hashPassword(DEMO_PASSWORD), now);
    const userId = Number(user.lastInsertRowid);

    const coastal = db
      .prepare(
        "INSERT INTO projects (user_id, title, type, client_name, description, status, created_at) VALUES (?, ?, ?, ?, ?, 'active', ?)",
      )
      .run(
        userId,
        COASTAL_TITLE,
        "editorial",
        "Atelier Nord",
        "Demonstration project. A slow, wind-worn editorial on the Brittany coast — linen, salt, late light.",
        now,
      );
    const coastalId = Number(coastal.lastInsertRowid);

    const cliffShoot = db
      .prepare(
        `INSERT INTO shoots
          (user_id, project_id, title, shoot_date, start_time, end_time, location, participants,
           description, creative_direction, deliverables, budget_cents, notes, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)`,
      )
      .run(
        userId,
        coastalId,
        "Golden hour at the cliffs",
        dateInDays(5),
        "17:30",
        "20:00",
        "Pointe de la Torche, Brittany",
        "Joy (photographer), Maëlle (model), Yann (assistant)",
        "Hero images for the autumn editorial story.",
        "Wind-forward, natural light only, warm grain. Linen and raw silk against granite. Keep framing loose and cinematic.",
        "12 retouched stills · 1 hero vertical",
        85000,
        "Tide comes in at 19:40 — shoot the wide ledge first. Backup location: Kermorvan point.",
        now,
      );
    const cliffId = Number(cliffShoot.lastInsertRowid);

    const cliffShots: [string, string, string, string | null, string | null, string | null][] = [
      ["Wide: figure on the ridge", "done", "high", "Cliff ridge", "Joy", "35mm f/1.4"],
      ["Detail: linen in wind", "done", "normal", "Cliff edge", "Joy", "85mm f/1.8"],
      ["Medium: profile against the sea", "todo", "high", "Lower rocks", "Joy", "85mm f/1.8"],
      ["Movement: walking through frame", "todo", "normal", "Path", "Yann", "35mm f/1.4"],
      ["Portrait: direct gaze, golden rim", "todo", "critical", "Cliff edge", "Joy", "85mm f/1.8"],
      ["Texture: granite and fabric", "todo", "low", "Rocks", "Joy", "100mm macro"],
      ["Backlit silhouette at sunset", "todo", "high", "Ridge", "Joy", "35mm f/1.4"],
      ["Closing wide: figure small in landscape", "todo", "normal", "Headland", "Joy", "24mm f/2.8"],
    ];

    const insertShot = db.prepare(
      `INSERT INTO shots
        (user_id, shoot_id, name, description, priority, location, assigned_to, equipment, status, position, created_at)
       VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)`,
    );

    cliffShots.forEach(([name, status, priority, location, assigned, equipment], index) => {
      insertShot.run(userId, cliffId, name, priority, location, assigned, equipment, status, index + 1, now);
    });

    const cafe = db
      .prepare(
        "INSERT INTO projects (user_id, title, type, client_name, description, status, created_at) VALUES (?, ?, ?, ?, ?, 'active', ?)",
      )
      .run(
        userId,
        "DEMO — Café Lune brand film",
        "film",
        "Café Lune",
        "Demonstration project. A 40-second brand film: morning rituals, steam, hands, quiet light.",
        now,
      );
    const cafeId = Number(cafe.lastInsertRowid);

    const cafeShoot = db
      .prepare(
        `INSERT INTO shoots
          (user_id, project_id, title, shoot_date, start_time, end_time, location, participants,
           description, creative_direction, deliverables, budget_cents, notes, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'planned', ?)`,
      )
      .run(
        userId,
        cafeId,
        "Interview + b-roll day",
        dateInDays(12),
        "09:00",
        "15:00",
        "Café Lune, Nantes",
        "Joy (director/DP), two staff",
        "Owner interview plus atmospheric b-roll.",
        "Quiet, observational. Available light, slow moves, no music on set.",
        "1 × 40s film · 6 vertical cutdowns",
        240000,
        "Shoot before service (09:00–11:30). Steam reads best backlit by the window.",
        now,
      );
    const cafeShootId = Number(cafeShoot.lastInsertRowid);

    const cafeShots: [string, string, string, string | null, string | null, string | null][] = [
      ["Interview: owner, window seat", "todo", "high", "Window seat", "Joy", "50mm f/2"],
      ["Macro: espresso pour", "todo", "normal", "Counter", "Joy", "100mm macro"],
      ["Hands: dough and flour", "todo", "normal", "Prep table", "Joy", "35mm f/2"],
      ["Wide: empty room, morning light", "todo", "low", "Main room", "Joy", "24mm f/2.8"],
    ];

    cafeShots.forEach(([name, status, priority, location, assigned, equipment], index) => {
      insertShot.run(userId, cafeShootId, name, priority, location, assigned, equipment, status, index + 1, now);
    });

    db.exec("COMMIT");
    return userId;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

type BoardImage = {
  file: string;
  filename: string;
  width: number;
  height: number;
  x: number;
  y: number;
};

function seedDemoBoard(userId: number): void {
  const existing = db
    .prepare("SELECT id FROM boards WHERE user_id = ? AND title = ?")
    .get(userId, BOARD_TITLE);
  if (existing) {
    console.log("Demo board already seeded.");
    return;
  }

  const project = db
    .prepare("SELECT id FROM projects WHERE user_id = ? AND title = ?")
    .get(userId, COASTAL_TITLE) as { id: number } | undefined;

  const dir = uploadsDir();
  mkdirSync(dir, { recursive: true });

  const images: BoardImage[] = [
    { file: "01.jpg", filename: "coastal-01-portrait.jpg", width: 300, height: 450, x: 420, y: 130 },
    { file: "02.jpg", filename: "coastal-02-linen.jpg", width: 400, height: 267, x: 760, y: 140 },
    { file: "03.jpg", filename: "coastal-03-wide.jpg", width: 400, height: 267, x: 1100, y: 130 },
    { file: "04.jpg", filename: "coastal-04-granite.jpg", width: 300, height: 300, x: 760, y: 450 },
    { file: "05.jpg", filename: "coastal-05-backlit.jpg", width: 300, height: 450, x: 1100, y: 430 },
  ];

  const palette = JSON.stringify(["#c8a15f", "#e7d3a8", "#6b5f4c", "#2f3a38"]);
  const now = new Date().toISOString();

  db.exec("BEGIN");
  try {
    const board = db
      .prepare("INSERT INTO boards (user_id, project_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
      .run(userId, project?.id ?? null, BOARD_TITLE, now, now);
    const boardId = Number(board.lastInsertRowid);

    const insertUpload = db.prepare(
      "INSERT INTO uploads (user_id, board_id, filename, mime, size, path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    const insertItem = db.prepare(
      `INSERT INTO board_items
        (user_id, board_id, kind, x, y, width, height, z, text, color, upload_id, source_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
    );

    insertItem.run(
      userId,
      boardId,
      "note",
      90,
      180,
      280,
      210,
      1,
      "Wind, salt, late light. Linen against granite. Keep framing loose and cinematic.",
      "amber",
      null,
      now,
    );

    let z = 2;
    for (const image of images) {
      const stored = `${randomUUID()}.jpg`;
      const target = path.join(dir, stored);
      copyFileSync(path.join(process.cwd(), "public", "demo", "board", image.file), target);
      const size = statSync(target).size;
      const upload = insertUpload.run(
        userId,
        boardId,
        image.filename,
        "image/jpeg",
        size,
        stored,
        now,
      );
      insertItem.run(
        userId,
        boardId,
        "image",
        image.x,
        image.y,
        image.width,
        image.height,
        z,
        null,
        null,
        Number(upload.lastInsertRowid),
        now,
      );
      z += 1;
    }

    insertItem.run(userId, boardId, "palette", 420, 630, 240, 150, z, null, palette, null, now);
    z += 1;
    insertItem.run(
      userId,
      boardId,
      "note",
      720,
      800,
      300,
      180,
      z,
      "No flash. Keep grain in post. Deliver 12 stills + one hero vertical.",
      "slate",
      null,
      now,
    );

    db.exec("COMMIT");
    console.log("Seeded the demo moodboard.");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get(DEMO_EMAIL) as
  | { id: number }
  | undefined;

let userId: number;
if (existingUser) {
  userId = existingUser.id;
  console.log("Demo workspace already present.");
} else {
  userId = seedWorkspace();
  console.log("Seeded the demo workspace.");
}

seedDemoBoard(userId);

console.log(`  Email:    ${DEMO_EMAIL}`);
console.log(`  Password: ${DEMO_PASSWORD}`);
console.log("All demo content is labeled DEMO and is safe to delete.");
