import type { z } from "zod";
import type { taskSchema } from "../schemas/taskSchema";

export type TaskInput = z.infer<typeof taskSchema>;
export type Task = TaskInput & {
  id: string;
  createdAt: string;
  completedAt: string | null;
};
