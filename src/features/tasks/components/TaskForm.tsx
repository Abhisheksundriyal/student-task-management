"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToday } from "@/store/hooks";
import { taskSchema, priorities, statuses } from "../schemas/taskSchema";
import {
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useGetTasksQuery,
  errorMessage,
} from "../api/taskApi";
import type { Task } from "../types/task.types";
import { defaultSubjects, subjectList } from "../helpers";
import { Choice } from "./TaskControls";

export default function TaskForm({ task }: { task?: Task }) {
  const params = useSearchParams();
  const today = useToday();
  const router = useRouter();
  const { data: tasks = [] } = useGetTasksQuery();
  const subjects = Array.from(new Set([...subjectList(tasks), ...defaultSubjects]));
  const [status, setStatus] = useState<string>(task?.status ?? "To do");
  const [priority, setPriority] = useState<string>(task?.priority ?? "Medium");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [create, { isLoading: creating }] = useCreateTaskMutation();
  const [update, { isLoading: editing }] = useUpdateTaskMutation();
  const busy = creating || editing;
  const back = task
    ? "/tasks/" + task.id
    : params.has("date")
      ? "/calendar?date=" + params.get("date")
      : "/tasks";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = Object.fromEntries(new FormData(form));
    const result = taskSchema.safeParse({ ...input, status, priority });
    if (!result.success) {
      const fields = result.error.flatten().fieldErrors;
      setErrors(fields);
      form.querySelector<HTMLElement>('[name="' + Object.keys(fields)[0] + '"]')?.focus();
      return;
    }
    setErrors({});
    try {
      const saved = task
        ? await update({ id: task.id, changes: result.data }).unwrap()
        : await create(result.data).unwrap();
      toast.success(task ? "Changes saved" : "Task created");
      router.replace("/tasks/" + saved.id);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  return (
    <div className="form-container">
      <Link href={back} className="back-link">
        <ArrowLeft />
        {task ? "Task details" : params.has("date") ? "Calendar" : "My tasks"}
      </Link>
      <Card className="panel gap-5 p-5 sm:p-8">
        <h2 className="panel-heading">{task ? "Edit task" : "Create a task"}</h2>
        <form onSubmit={submit} className="task-form" noValidate>
          <div className="field full">
            <Label htmlFor="title">Task title</Label>
            <Input
              id="title"
              name="title"
              placeholder="e.g. Finish the calculus worksheet"
              maxLength={120}
              required
              defaultValue={task?.title}
              aria-invalid={!!errors.title}
              aria-describedby="title-error"
            />
            {errors.title && (
              <small id="title-error" role="alert">
                {errors.title[0]}
              </small>
            )}
          </div>
          <div className="field">
            <Label htmlFor="subject">Subject</Label>
            <Input
              name="subject"
              id="subject"
              list="subjects"
              required
              autoComplete="off"
              placeholder="Choose or type a subject"
              maxLength={50}
              defaultValue={task?.subject ?? params.get("subject") ?? ""}
              aria-invalid={!!errors.subject}
              aria-describedby="subject-error"
            />
            <datalist id="subjects">
              {subjects.map((subject) => (
                <option value={subject} key={subject} />
              ))}
            </datalist>
            {errors.subject && (
              <small id="subject-error" role="alert">
                {errors.subject[0]}
              </small>
            )}
          </div>
          <div className="field">
            <Label htmlFor="dueDate">Due date</Label>
            <Input
              id="dueDate"
              name="dueDate"
              type="date"
              min="1000-01-01"
              max="9999-12-31"
              required
              defaultValue={task?.dueDate ?? params.get("date") ?? today}
              aria-invalid={!!errors.dueDate}
              aria-describedby="due-error"
            />
            {errors.dueDate && (
              <small id="due-error" role="alert">
                {errors.dueDate[0]}
              </small>
            )}
          </div>
          <div className="field">
            <Label htmlFor="priority">Priority</Label>
            <Choice
              id="priority"
              label="Priority"
              options={priorities}
              value={priority}
              onChange={setPriority}
            />
          </div>
          <div className="field">
            <Label htmlFor="status">Status</Label>
            <Choice
              id="status"
              label="Status"
              options={statuses}
              value={status}
              onChange={setStatus}
            />
          </div>
          <div className="field full">
            <Label htmlFor="description">
              Description <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="description"
              name="description"
              maxLength={3000}
              rows={5}
              className="min-h-32"
              defaultValue={task?.description}
              placeholder="Add instructions, notes or reminders…"
            />
          </div>
          <div className="full flex justify-end gap-3 border-t pt-5">
            <Button type="button" asChild size="lg" variant="outline">
              <Link href={back}>Cancel</Link>
            </Button>
            <Button type="submit" size="lg" disabled={busy}>
              {task ? <Check /> : <Plus />}
              {busy ? "Saving…" : task ? "Save changes" : "Create task"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
