import { db } from "../lib/db";
import { hashPassword } from "../lib/password";

const DEMO_EMAIL = "demo@storyflow.local";
const DEMO_PASSWORD = "storyflow-demo";

const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(DEMO_EMAIL) as
  | { id: number }
  | undefined;

if (existing) {
  console.log(`Demo workspace already seeded (${DEMO_EMAIL}). Nothing to do.`);
  process.exit(0);
}

function dateInDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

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
      "DEMO — Coastal Editorial",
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
    insertShot.run(
      userId,
      cliffId,
      name,
      priority,
      location,
      assigned,
      equipment,
      status,
      index + 1,
      now,
    );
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
  console.log("Seeded the demo workspace.");
  console.log(`  Email:    ${DEMO_EMAIL}`);
  console.log(`  Password: ${DEMO_PASSWORD}`);
  console.log("All demo content is labeled DEMO and is safe to delete.");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}
