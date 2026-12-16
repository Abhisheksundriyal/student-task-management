"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Undo2, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToday } from "@/store/hooks";
import { useGetTaskQuery, useUpdateTaskMutation, errorMessage } from "../api/taskApi";
import { formatted } from "../dates";
import { completed, subjectColor, overdue } from "../helpers";
import { Priority, TaskState } from "./TaskControls";
import DeleteTaskDialog from "./DeleteTaskDialog";
import TaskForm from "./TaskForm";

export default function TaskDetails({ id, edit = false }: { id: string; edit?: boolean }) {
  const { currentData: task, error, refetch } = useGetTaskQuery(id);
  const [update, { isLoading }] = useUpdateTaskMutation();
  const [deleting, setDeleting] = useState(false);
  const today = useToday();
  if (!task || error) return <TaskState error={error} retry={refetch} />;
  if (edit) return <TaskForm task={task} key={id} />;
  const done = completed(task);
  async function toggle() {
    try {
      await update({ id, changes: { status: done ? "To do" : "Completed" } }).unwrap();
      toast.success(done ? "Task reopened" : "Task completed");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  return (
    <div className="form-container">
      <Link href="/tasks" className="back-link">
        <ArrowLeft />
        My tasks
      </Link>
      <Card className="panel p-5 sm:p-8">
        <div>
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="subject-dot" style={{ background: subjectColor(task.subject) }} />
            {task.subject}
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight">{task.title}</h2>
        </div>
        <dl className="grid gap-5 rounded-xl bg-muted p-5 text-sm sm:grid-cols-3">
          <div>
            <dt>Status</dt>
            <dd className="status" data-status={task.status}>
              {task.status}
            </dd>
          </div>
          <div>
            <dt>Priority</dt>
            <dd>
              <Priority value={task.priority} />
            </dd>
          </div>
          <div>
            <dt>Due date</dt>
            <dd className={overdue(task, today) ? "text-destructive" : ""}>
              {formatted(task.dueDate)}
              {overdue(task, today) ? " · Overdue" : ""}
            </dd>
          </div>
        </dl>
        <div>
          <h3 className="mb-2 text-sm font-semibold">Description</h3>
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-muted-foreground">
            {task.description || "No description added."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t pt-5">
          <Button
            variant="ghost"
            className="mr-auto text-destructive hover:text-destructive"
            onClick={() => setDeleting(true)}
          >
            <Trash2 />
            Delete
          </Button>
          <Button variant="outline" asChild>
            <Link href={"/tasks/" + id + "/edit"}>
              <Pencil />
              Edit task
            </Link>
          </Button>
          <Button onClick={toggle} disabled={isLoading}>
            {done ? (
              <>
                <Undo2 />
                Reopen task
              </>
            ) : (
              <>
                <Check />
                Mark complete
              </>
            )}
          </Button>
        </div>
        <DeleteTaskDialog task={task} open={deleting} onOpenChange={setDeleting} redirect />
      </Card>
    </div>
  );
}
