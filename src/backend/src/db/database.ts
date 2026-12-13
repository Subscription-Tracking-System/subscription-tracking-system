import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { MIGRATIONS } from "./migrations.js";

export type Database = DatabaseSync;

// Loaded with require so bundlers and test runners that do not know the new built-in leave it alone.
const sqlite = () => {
  try {
    return createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
  } catch {
    throw new Error(`DB_PATH needs Node.js 22.13 or newer (built-in SQLite); this is Node.js ${process.versions.node}.`);
  }
};

/**
 * Opens (and creates if needed) the SQLite database at `path` and brings its schema up to date.
 * ":memory:" gives a private in-memory database (tests). Uses the SQLite engine built into Node.js
 * 22.13+ (node:sqlite), so no native module has to be compiled.
 */
export function openDatabase(path: string): Database {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new (sqlite().DatabaseSync)(path);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA busy_timeout = 5000");
  if (path !== ":memory:") db.exec("PRAGMA journal_mode = WAL"); // durable writes, readers do not block
  migrate(db);
  return db;
}

/** Applies the migrations that the database does not have yet, each in its own transaction. */
export function migrate(db: Database): number {
  db.exec("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)");
  const row = db.prepare("SELECT MAX(version) AS v FROM schema_version").get() as { v: number | null };
  const current = row.v ?? 0;
  if (current > MIGRATIONS.length) throw new Error(`Database schema v${current} is newer than this app (v${MIGRATIONS.length})`);
  for (let v = current + 1; v <= MIGRATIONS.length; v++) {
    transaction(db, () => {
      db.exec(MIGRATIONS[v - 1]!);
      db.prepare("INSERT INTO schema_version (version) VALUES (?)").run(v);
    });
  }
  return MIGRATIONS.length;
}

/** Runs `fn` atomically: everything or nothing is written. */
export function transaction<T>(db: Database, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

/** Creates the user row the first time a user writes (users come from the auth stub token). */
export function ensureUser(db: Database, userId: string, now: string): void {
  db.prepare("INSERT OR IGNORE INTO users (id, created_at) VALUES (?, ?)").run(userId, now);
}
