import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SCHEMA_SQL } from "./schema";

const globalForDb = globalThis as unknown as { storyflowDb?: DatabaseSync };

function openDatabase(): DatabaseSync {
  const dbPath =
    process.env.STORYFLOW_DB ?? path.join(process.cwd(), "data", "storyflow.db");

  if (dbPath !== ":memory:") {
    mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const database = new DatabaseSync(dbPath);
  database.exec("PRAGMA journal_mode = WAL;");
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec("PRAGMA busy_timeout = 5000;");
  database.exec(SCHEMA_SQL);
  return database;
}

export const db: DatabaseSync = globalForDb.storyflowDb ?? openDatabase();

if (process.env.NODE_ENV !== "production") {
  globalForDb.storyflowDb = db;
}
