"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToday } from "@/store/hooks";
import { TaskTable } from "@/features/tasks";
import { AddTask, Choice, TaskState } from "@/features/tasks/components/TaskControls";
import { useGetTasksQuery } from "@/features/tasks/api/taskApi";
import { priorities, statuses } from "@/features/tasks/schemas/taskSchema";
import { byDeadline, subjectList, overdue, matchesTask } from "@/features/tasks/helpers";
import { inPeriod } from "@/features/tasks/dates";

export default function TasksPage() {
  const { data: tasks, error, refetch } = useGetTasksQuery();
  const params = useSearchParams();
  const today = useToday();
  const query = params.get("q") || "";
  const search = useRef<HTMLInputElement>(null);

  // Let the browser handle typing while Next updates the URL in a transition.
  // Sync a reset or navigation only once the router has caught up.
  useEffect(() => {
    const current = new URLSearchParams(window.location.search).get("q") || "";
    if (search.current && current === query && search.current.value !== query) {
      search.current.value = query;
    }
  }, [query]);

  if (!tasks) return <TaskState error={error} retry={refetch} />;
  const status = params.get("status") || "";
  const priority = params.get("priority") || "";
  const subject = params.get("subject") || "";
  const sort = params.get("sort") || "Due date";
  const period = params.get("period") || "All time";
  const subjects = subjectList(tasks);
  if (subject && !subjects.includes(subject)) subjects.push(subject);
  let allSubjects = "All subjects";
  while (subjects.includes(allSubjects)) allSubjects += " (all)";
  const filtered = tasks.filter(
    (t) =>
      (!status || (status === "Overdue" ? overdue(t, today) : t.status === status)) &&
      (!priority || t.priority === priority) &&
      (!subject || t.subject === subject) &&
      inPeriod(t.dueDate, today, period) &&
      matchesTask(t, query),
  );
  if (sort === "Due date") filtered.sort(byDeadline);
  if (sort === "Priority")
    filtered.sort(
      (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority) || byDeadline(a, b),
    );
  if (sort === "Title") filtered.sort((a, b) => a.title.localeCompare(b.title));

  function filter(key: string, value: string, reset = "") {
    const next = new URLSearchParams(window.location.search);
    if (value === reset) next.delete(key);
    else next.set(key, value);
    window.history.replaceState(null, "", next.size ? "/tasks?" + next : "/tasks");
  }
  return (
    <section className="panel overflow-hidden">
      <div className="panel-header">
        <h2 className="panel-heading min-w-0 truncate">
          {subject || status || "All tasks"}{" "}
          <span className="ml-1 text-sm font-medium text-muted-foreground">
            ({filtered.length})
          </span>
        </h2>
        <AddTask
          href={subject ? "/tasks/create?subject=" + encodeURIComponent(subject) : undefined}
        />
      </div>
      <div className="filters">
        <label className="relative min-w-40 flex-1">
          <Search size={16} className="absolute top-2.5 left-3 text-muted-foreground" />
          <Input
            aria-label="Filter tasks"
            placeholder="Filter tasks..."
            ref={search}
            defaultValue={query}
            onChange={(e) => filter("q", e.target.value)}
            className="pl-9"
          />
        </label>
        <Choice
          label="Filter by subject"
          value={subject || allSubjects}
          options={[allSubjects, ...subjects]}
          onChange={(v) => filter("subject", v, allSubjects)}
        />
        <Choice
          label="Filter by status"
          value={status || "All statuses"}
          options={["All statuses", ...statuses, "Overdue"]}
          onChange={(v) => filter("status", v, "All statuses")}
        />
        <Choice
          label="Filter by priority"
          value={priority || "All priorities"}
          options={["All priorities", ...priorities]}
          onChange={(v) => filter("priority", v, "All priorities")}
        />
        <Choice
          label="Sort by"
          value={sort}
          options={["Due date", "Priority", "Newest first", "Title"]}
          onChange={(v) => filter("sort", v, "Due date")}
        />
        {period !== "All time" && (
          <Button variant="secondary" onClick={() => filter("period", "")}>
            {period}
            <X />
          </Button>
        )}
        {!!params.size && (
          <Button variant="ghost" onClick={() => window.history.replaceState(null, "", "/tasks")}>
            Reset
          </Button>
        )}
      </div>
      <TaskTable
        tasks={filtered}
        emptyText={
          tasks.length ? "No tasks match these filters." : "Add your first task to get started."
        }
      />
    </section>
  );
}
