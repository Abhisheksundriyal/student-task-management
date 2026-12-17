import { getDb, insertTask } from "@/lib/db";
import type { Task, TaskInput } from "@/features/tasks/types/task.types";

// Bind the owner once. Neither URLs nor submitted task fields select a workspace.
export function sqliteTasks(owner: string) {
  const columns =
    "id, title, subject, description, dueDate, priority, status, createdAt, completedAt";
  function getTasks(): Task[] {
    return getDb()
      .prepare(`SELECT ${columns} FROM tasks WHERE owner=? ORDER BY createdAt DESC, rowid DESC`)
      .all(owner) as Task[];
  }
  function getTask(id: string): Task | undefined {
    return getDb().prepare(`SELECT ${columns} FROM tasks WHERE owner=? AND id=?`).get(owner, id) as
      Task | undefined;
  }
  function createTask(input: TaskInput): Task {
    const now = new Date().toISOString();
    const task = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
      completedAt: input.status === "Completed" ? now : null,
    };
    insertTask(getDb(), task, owner);
    return task;
  }

  function updateTask(id: string, changes: Partial<TaskInput>): Task | undefined {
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
        "UPDATE tasks SET title=?, subject=?, description=?, dueDate=?, priority=?, status=?, completedAt=? WHERE id=? AND owner=?",
      ).run(
        task.title,
        task.subject,
        task.description,
        task.dueDate,
        task.priority,
        task.status,
        task.completedAt,
        id,
        owner,
      );
      db.exec("COMMIT");
      return task;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  function deleteTask(id: string): boolean {
    return getDb().prepare("DELETE FROM tasks WHERE id=? AND owner=?").run(id, owner).changes === 1;
  }

  return { getTasks, getTask, createTask, updateTask, deleteTask };
}
