"use client";
import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Ellipsis, Eye, Pencil, Trash2, Clock3 } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { useToday } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { useUpdateTaskMutation, errorMessage } from "../api/taskApi";
import { completed, overdue, subjectColor } from "../helpers";
import { relativeDate, formatted } from "../dates";
import type { Task } from "../types/task.types";
import { Priority, EmptyList } from "./TaskControls";
import DeleteTaskDialog from "./DeleteTaskDialog";

function TaskRow({ task, compact }: { task: Task; compact: boolean }) {
  const today = useToday();
  const [deleting, setDeleting] = useState(false);
  const [update, { isLoading }] = useUpdateTaskMutation();
  const url = "/tasks/" + task.id;
  const done = completed(task);
  async function changeStatus(status: Task["status"]) {
    try {
      await update({ id: task.id, changes: { status } }).unwrap();
      toast.success(
        status === "Completed"
          ? "Task completed"
          : status === "To do"
            ? "Moved to To do"
            : "Task started",
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <TableRow>
      <TableCell className="check-cell">
        <Checkbox
          aria-label={(done ? "Reopen " : "Complete ") + task.title}
          className="size-[18px] rounded-[5px] border-[#bcc6cd] shadow-none"
          checked={done}
          disabled={isLoading}
          onCheckedChange={() => changeStatus(done ? "To do" : "Completed")}
        />
      </TableCell>
      <TableCell className="title-cell">
        <Link className={cn("task-link", done && "text-muted-foreground line-through")} href={url}>
          {task.title}
        </Link>
        <div className="task-subject">
          <span className="subject-dot" style={{ background: subjectColor(task.subject) }} />
          <span className="truncate">{task.subject}</span>
        </div>
      </TableCell>
      <TableCell className="priority-cell">
        <Priority value={task.priority} />
      </TableCell>
      <TableCell className="due-cell">
        <span
          className={cn(
            "flex items-center gap-2",
            overdue(task, today) ? "text-destructive" : "text-muted-foreground",
          )}
          title={formatted(task.dueDate)}
        >
          <CalendarDays size={15} />
          {relativeDate(task.dueDate, today)}
        </span>
      </TableCell>
      {!compact && (
        <TableCell className="status-cell">
          <span className="status" data-status={task.status}>
            {task.status}
          </span>
        </TableCell>
      )}
      <TableCell className="menu-cell">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={"Actions for " + task.title}>
              <Ellipsis className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-40">
            <DropdownMenuItem asChild>
              <Link href={url}>
                <Eye />
                View details
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={url + "/edit"}>
                <Pencil />
                Edit task
              </Link>
            </DropdownMenuItem>
            {!done && (
              <DropdownMenuItem
                disabled={isLoading}
                onSelect={() => changeStatus(task.status === "To do" ? "In progress" : "To do")}
              >
                <Clock3 />
                {task.status === "To do" ? "Start task" : "Move to To do"}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DeleteTaskDialog task={task} open={deleting} onOpenChange={setDeleting} />
      </TableCell>
    </TableRow>
  );
}

type Props = { tasks: Task[]; compact?: boolean; emptyText?: string };
export default function TaskTable({ tasks, compact = false, emptyText }: Props) {
  if (!tasks.length) return <EmptyList text={emptyText} />;
  return (
    <div className={cn("task-list", compact && "compact")}>
      <Table aria-label="Tasks">
        <TableHeader>
          <TableRow>
            <TableHead className="check-cell">
              <span className="sr-only">Complete</span>
            </TableHead>
            <TableHead>Task name</TableHead>
            <TableHead className="priority-cell">Priority</TableHead>
            <TableHead className="due-cell">Due date</TableHead>
            {!compact && <TableHead className="status-cell">Status</TableHead>}
            <TableHead className="menu-cell">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} compact={compact} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
