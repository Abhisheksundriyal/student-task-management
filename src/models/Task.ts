import type { Task, TaskInput } from "@/features/tasks/types/task.types";

// The local project uses SQLite. Hosted requests get a browser-specific store.
async function repository() {
  if (process.env.TASK_STORAGE === "netlify") {
    const { hostedTasks } = await import("./hostedTasks");
    return hostedTasks();
  }
  return import("./sqliteTasks");
}

export async function getTasks(): Promise<Task[]> {
  return (await repository()).getTasks();
}
export async function getTask(id: string): Promise<Task | undefined> {
  return (await repository()).getTask(id);
}
export async function createTask(input: TaskInput): Promise<Task> {
  return (await repository()).createTask(input);
}
export async function updateTask(
  id: string,
  changes: Partial<TaskInput>,
): Promise<Task | undefined> {
  return (await repository()).updateTask(id, changes);
}
export async function deleteTask(id: string): Promise<boolean> {
  return (await repository()).deleteTask(id);
}
