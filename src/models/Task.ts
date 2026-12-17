import { taskSchema } from "@/features/tasks/schemas/taskSchema";

// Called only after the task API verifies the session.
export async function taskRepository(username: string, request: Request) {
  if (process.env.TASK_STORAGE === "netlify") {
    const { hostedTasks } = await import("./hostedTasks");
    const day = taskSchema.shape.dueDate.safeParse(request.headers.get("x-study-day")).data;
    return hostedTasks(username, day);
  }
  const { sqliteTasks } = await import("./sqliteTasks");
  return sqliteTasks(username);
}

export type TaskRepository = Awaited<ReturnType<typeof taskRepository>>;
