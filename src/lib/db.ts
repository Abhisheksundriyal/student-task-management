import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { demoTasks } from "@/models/demo";
import type { Task } from "@/features/tasks/types/task.types";

let connection: DatabaseSync | undefined;

export function insertTask(db: DatabaseSync, task: Task, owner: string) {
  db.prepare(
    "INSERT INTO tasks (id,title,subject,description,dueDate,priority,status,createdAt,completedAt,owner) VALUES (?,?,?,?,?,?,?,?,?,?)",
  ).run(
    task.id,
    task.title,
    task.subject,
    task.description,
    task.dueDate,
    task.priority,
    task.status,
    task.createdAt,
    task.completedAt,
    owner,
  );
}

// Open lazily so builds never initialize the user's database.
export function getDb(): DatabaseSync {
  if (connection) return connection;
  const file = process.env.DATABASE_PATH || "./data/tasks.sqlite";
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try {
    db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; BEGIN IMMEDIATE;");
    // A schema version prevents re-seeding after the last task is deleted.
    const version = Number(db.prepare("PRAGMA user_version").get()?.user_version);
    if (version === 0) {
      db.exec(`CREATE TABLE tasks (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, subject TEXT NOT NULL,
        description TEXT NOT NULL, dueDate TEXT NOT NULL,
        priority TEXT NOT NULL CHECK(priority IN ('High','Medium','Low')),
        status TEXT NOT NULL CHECK(status IN ('To do','In progress','Completed')),
        createdAt TEXT NOT NULL, completedAt TEXT
      ) STRICT; PRAGMA user_version=1;`);
    }
    if (version < 2) {
      // The reserved local student account owns the pre-login task list.
      db.exec(`ALTER TABLE tasks ADD COLUMN owner TEXT NOT NULL DEFAULT 'student';
        CREATE INDEX tasks_by_owner ON tasks(owner, createdAt);
        CREATE TABLE users (
          username TEXT PRIMARY KEY, passwordHash TEXT NOT NULL
        ) STRICT;
        CREATE TABLE sessions (
          tokenHash TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES users(username),
          expires INTEGER NOT NULL
        ) STRICT;
        PRAGMA user_version=2;`);
    }
    if (version === 0 && process.env.SEED_DEMO !== "false") {
      for (const task of demoTasks()) insertTask(db, task, "student");
    }
    db.exec("COMMIT");
    connection = db;
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
