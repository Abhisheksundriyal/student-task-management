import type { Store } from "@netlify/blobs";
import { blobStore } from "@/lib/blobs";
import type { Task, TaskInput } from "@/features/tasks/types/task.types";
import { demoTasks } from "./demo";

export const legacyCookie = "__Host-studyflow";

export function hostedTasks(username: string, day?: string) {
  return blobTasks(blobStore("studyflow-tasks"), username, day);
}

// A legacy cookie is a capability for the old anonymous list only. It can
// never address the new account store. Copying preserves the original list.
export async function importLegacyTasks(username: string, key?: string) {
  if (!key || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key))
    return false;
  const previous = (await blobStore("student-tasks").get(key, { type: "json" })) as Task[] | null;
  if (!previous) return false;
  await hostedTasks(username).importTasks(previous);
  return true;
}

export function blobTasks(store: Store, key: string, day?: string) {
  // Keep a single small document per workspace. Retry if a second tab wrote first.
  async function access<T>(
    operation: (tasks: Task[]) => T,
    write = false,
    importing = false,
  ): Promise<T> {
    for (let attempt = 0; attempt < 4; attempt++) {
      const snapshot = await store.getWithMetadata(key, { type: "json" });
      // Only untouched starter examples can be replaced during an import.
      const samples = key === "student" && !importing && !snapshot;
      const tasks: Task[] = snapshot
        ? importing && snapshot.metadata?.samples
          ? []
          : snapshot.data
        : samples
          ? demoTasks(day)
          : [];
      const result = operation(tasks);
      if (snapshot && !write) return result;
      const condition = snapshot ? { onlyIfMatch: snapshot.etag } : { onlyIfNew: true };
      const saved = await store.setJSON(key, tasks, {
        ...condition,
        metadata: { samples: samples && !write },
      });
      if (saved.modified) return result;
    }
    throw new Error("Concurrent changes to the task list. Please retry.");
  }
  return {
    importTasks: (previous: Task[]) =>
      access(
        (tasks) => {
          const ids = new Set(tasks.map((task) => task.id));
          for (const task of previous) {
            if (!ids.has(task.id)) tasks.push(task);
          }
        },
        true,
        true,
      ),
    getTasks: () => access((tasks) => tasks),
    getTask: (id: string) => access((tasks) => tasks.find((task) => task.id === id)),
    createTask: (input: TaskInput) =>
      access((tasks) => {
        const now = new Date().toISOString();
        const task = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: now,
          completedAt: input.status === "Completed" ? now : null,
        };
        tasks.unshift(task);
        return task;
      }, true),
    updateTask: (id: string, changes: Partial<TaskInput>) =>
      access((tasks) => {
        const task = tasks.find((item) => item.id === id);
        if (!task) return;
        Object.assign(task, changes);
        task.completedAt =
          task.status === "Completed" ? (task.completedAt ?? new Date().toISOString()) : null;
        return task;
      }, true),
    deleteTask: (id: string) =>
      access((tasks) => {
        const index = tasks.findIndex((task) => task.id === id);
        if (index < 0) return false;
        tasks.splice(index, 1);
        return true;
      }, true),
  };
}
