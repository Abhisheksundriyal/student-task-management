import { getDb, insertTask } from "@/lib/db";
import type { Task, TaskInput } from "@/features/tasks/types/task.types";

export function getTasks(): Task[] {
  return getDb().prepare("SELECT * FROM tasks ORDER BY createdAt DESC, rowid DESC").all() as Task[];
}
export function getTask(id: string): Task | undefined {
  return getDb().prepare("SELECT * FROM tasks WHERE id=?").get(id) as Task | undefined;
}
export function createTask(input: TaskInput): Task {
  const now = new Date().toISOString();
  const task = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: now,
    completedAt: input.status === "Completed" ? now : null,
  };
  insertTask(getDb(), task);
  return task;
}

export function updateTask(id: string, changes: Partial<TaskInput>): Task | undefined {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const current = getTask(id);
    if (!current) {
      db.exec("ROLLBACK");
      return;
    }
    const task = { ...current, ...changes };
    task.completedAt =
      task.status === "Completed" ? (current.completedAt ?? new Date().toISOString()) : null;
    db.prepare(
      "UPDATE tasks SET title=?, subject=?, description=?, dueDate=?, priority=?, status=?, completedAt=? WHERE id=?",
    ).run(
      task.title,
      task.subject,
      task.description,
      task.dueDate,
      task.priority,
      task.status,
      task.completedAt,
      id,
    );
    db.exec("COMMIT");
    return task;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
export function deleteTask(id: string): boolean {
  return getDb().prepare("DELETE FROM tasks WHERE id=?").run(id).changes === 1;
}
