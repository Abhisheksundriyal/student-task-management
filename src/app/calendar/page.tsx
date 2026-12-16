"use client";

import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToday } from "@/store/hooks";
import { TaskTable } from "@/features/tasks";
import { TaskState, AddTask } from "@/features/tasks/components/TaskControls";
import { useGetTasksQuery } from "@/features/tasks/api/taskApi";
import { byDeadline, subjectColor } from "@/features/tasks/helpers";
import { dateKey, localDate, formatted, shiftDate } from "@/features/tasks/dates";
import { taskSchema } from "@/features/tasks/schemas/taskSchema";

export default function CalendarPage() {
  const { data: tasks, error, refetch } = useGetTasksQuery();
  const today = useToday();
  const params = useSearchParams();
  const selected = taskSchema.shape.dueDate.safeParse(params.get("date")).data ?? today;
  if (!tasks) return <TaskState error={error} retry={refetch} />;
  const first = selected.slice(0, 8) + "01";
  const start = shiftDate(first, -((localDate(first).getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => shiftDate(start, i));
  const entries = tasks.filter((task) => task.dueDate === selected).sort(byDeadline);
  function choose(day: string) {
    window.history.replaceState(null, "", "/calendar?date=" + day);
  }
  function move(months: number) {
    const date = localDate(first);
    date.setMonth(date.getMonth() + months);
    if (date.getFullYear() >= 1000 && date.getFullYear() <= 9999) choose(dateKey(date));
  }
  return (
    <div className="calendar-page">
      <section className="panel calendar">
        <div className="flex items-center justify-between gap-1">
          <h2 className="panel-heading">{formatted(first, { month: "long", year: "numeric" })}</h2>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={() => choose(today)}>
              Today
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Previous month"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Next month" onClick={() => move(1)}>
              <ChevronRight />
            </Button>
          </div>
        </div>
        <div className="month-grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <strong key={d}>{d}</strong>
          ))}
          {days.map((day) => {
            const matches = tasks.filter((task) => task.dueDate === day);
            return (
              <button
                key={day}
                data-outside={!day.startsWith(first.slice(0, 7))}
                aria-pressed={selected === day}
                aria-current={day === today ? "date" : undefined}
                aria-label={formatted(day) + ", " + matches.length + " tasks"}
                onClick={() => choose(day)}
              >
                {localDate(day).getDate()}
                <span className="mt-1 flex h-1.5 gap-0.5">
                  {matches.slice(0, 3).map((t) => (
                    <span
                      className="size-1.5 rounded-full"
                      key={t.id}
                      style={{ background: subjectColor(t.subject) }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </section>
      <section className="panel overflow-hidden">
        <div className="panel-header border-b">
          <h2 className="panel-heading">{formatted(selected)}</h2>
          <AddTask href={"/tasks/create?date=" + selected} />
        </div>
        <TaskTable tasks={entries} compact emptyText="No tasks due on this day." />
      </section>
    </div>
  );
}
