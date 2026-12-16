"use client";
import Link from "next/link";
import { CircleAlert, Flag, ListChecks, LoaderCircle, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Task } from "../types/task.types";
import { errorMessage } from "../api/taskApi";

export function AddTask({
  href = "/tasks/create",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Button asChild className={className} size="lg">
      <Link href={href}>
        <Plus className="size-[18px]" />
        Add task
      </Link>
    </Button>
  );
}

export function Priority({ value }: { value: Task["priority"] }) {
  return (
    <Badge className="priority" data-level={value}>
      <Flag size={12} fill="currentColor" />
      {value}
    </Badge>
  );
}

export function Choice({
  label,
  value,
  options,
  onChange,
  id,
  className,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  id?: string;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((item) => (
          <SelectItem value={item} key={item}>
            {item}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function EmptyList({ text = "No tasks to show." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-14 text-center text-sm text-muted-foreground">
      <ListChecks size={30} />
      {text}
    </div>
  );
}

export function TaskState({ error, retry }: { error?: unknown; retry: () => void }) {
  const missing = error && typeof error === "object" && "status" in error && error.status === 404;
  return (
    <div
      className="panel flex min-h-64 flex-col items-center justify-center gap-4 text-center text-sm"
      role="status"
    >
      {error ? (
        <>
          <CircleAlert />
          {errorMessage(error)}
          {missing ? (
            <Button asChild>
              <Link href="/tasks">Back to my tasks</Link>
            </Button>
          ) : (
            <Button onClick={() => retry()}>Try again</Button>
          )}
        </>
      ) : (
        <>
          <LoaderCircle className="animate-spin text-primary" />
          Loading tasks…
        </>
      )}
    </div>
  );
}
