import { getStore, type Store } from "@netlify/blobs";
import { cookies, headers } from "next/headers";
import { taskSchema } from "@/features/tasks/schemas/taskSchema";
import type { Task, TaskInput } from "@/features/tasks/types/task.types";
import { demoTasks } from "./demo";

const cookieName = "__Host-studyflow";

// A missing workspace returns 404. Consume that response before the Blobs
// client tries to cancel a stream shared with the Next.js fetch cache.
export const storageFetch: typeof fetch = async (url, init) => {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (response.status !== 404) return response;
  await response.arrayBuffer();
  return new Response(null, { status: 404, headers: response.headers });
};

export async function hostedTasks() {
  const jar = await cookies();
  let key = jar.get(cookieName)?.value;
  if (!key || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(key)) {
    key = crypto.randomUUID();
    jar.set(cookieName, key, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  const day = taskSchema.shape.dueDate.safeParse((await headers()).get("x-study-day")).data;
  return blobTasks(
    getStore({ name: "student-tasks", consistency: "strong", fetch: storageFetch }),
    key,
    day,
  );
}

export function blobTasks(store: Store, key: string, day?: string) {
  // Keep a single small document per workspace. Retry if a second tab wrote first.
  async function access<T>(operation: (tasks: Task[]) => T, write = false): Promise<T> {
    for (let attempt = 0; attempt < 4; attempt++) {
      const snapshot = await store.getWithMetadata(key, { type: "json" });
      const tasks: Task[] = snapshot ? snapshot.data : demoTasks(day);
      const result = operation(tasks);
      if (snapshot && !write) return result;
      const condition = snapshot ? { onlyIfMatch: snapshot.etag } : { onlyIfNew: true };
      const saved = await store.setJSON(key, tasks, condition);
      if (saved.modified) return result;
    }
    throw new Error("Concurrent changes to the task list. Please retry.");
  }
  return {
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
