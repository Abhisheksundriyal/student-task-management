import { z } from "zod";

export const priorities = ["High", "Medium", "Low"] as const;
export const statuses = ["To do", "In progress", "Completed"] as const;

export const taskSchema = z.strictObject({
  title: z.string().trim().min(1, "Enter a task title.").max(120),
  subject: z.string().trim().min(1, "Choose or type a subject.").max(50),
  description: z.string().trim().max(3000),
  dueDate: z.iso
    .date("Choose a valid due date.")
    .refine((date) => date >= "1000-01-01", "Enter a four-digit year."),
  priority: z.enum(priorities),
  status: z.enum(statuses),
});

export const taskPatchSchema = taskSchema
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, "Provide at least one field.");
