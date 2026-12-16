"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  CircleCheck,
  Clock3,
  CircleAlert,
} from "lucide-react";
import { useAppSelector, useToday } from "@/store/hooks";
import { useGetTasksQuery } from "../api/taskApi";
import { byDeadline, completed, overdue } from "../helpers";
import { AddTask, TaskState } from "./TaskControls";
import TaskTable from "./TaskTable";
import ProgressChart from "./ProgressChart";

export default function Dashboard() {
  const { data: tasks, error, refetch } = useGetTasksQuery();
  const name = useAppSelector((s) => s.workspace.name);
  const today = useToday();
  const [tab, setTab] = useState("Upcoming");
  if (!tasks) return <TaskState error={error} retry={refetch} />;
  const due = tasks.filter((t) => !completed(t) && t.dueDate === today).length;
  const late = tasks.filter((t) => overdue(t, today)).sort(byDeadline);
  const done = tasks
    .filter(completed)
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  const upcoming = tasks.filter((t) => !completed(t) && t.dueDate >= today).sort(byDeadline);
  const visible = tab === "Completed" ? done : tab === "Overdue" ? late : upcoming;
  const stats = [
    {
      label: "Total tasks",
      count: tasks.length,
      Icon: ClipboardList,
      href: "/tasks",
      tone: "violet",
    },
    {
      label: "In progress",
      count: tasks.filter((t) => t.status === "In progress").length,
      Icon: Clock3,
      href: "/tasks?status=In+progress",
      tone: "amber",
    },
    {
      label: "Completed",
      count: done.length,
      Icon: CircleCheck,
      href: "/tasks?status=Completed",
      tone: "green",
    },
    {
      label: "Overdue",
      count: late.length,
      Icon: CircleAlert,
      href: "/tasks?status=Overdue",
      tone: "red",
    },
  ];
  return (
    <div className="page-stack">
      <section className="welcome">
        <div className="welcome-copy">
          <h2>Welcome back, {name.split(" ")[0]}!</h2>
          <p>
            {due ? (
              <>
                You have{" "}
                <b>
                  {due} {due === 1 ? "task" : "tasks"} due today
                </b>
                {!!late.length && (
                  <>
                    {" "}
                    and <b>{late.length} overdue</b>
                  </>
                )}
                .
              </>
            ) : late.length ? (
              <>
                You have{" "}
                <b>
                  {late.length} overdue {late.length === 1 ? "task" : "tasks"}
                </b>
                .
              </>
            ) : (
              "You’re all caught up for today."
            )}
          </p>
          <AddTask className="h-10 rounded-[11px] bg-white font-semibold text-[#164f42] shadow-sm hover:bg-emerald-50 has-[>svg]:px-5" />
        </div>
        <div className="welcome-art" aria-hidden="true" />
      </section>
      <section aria-label="Task totals" className="stats">
        {stats.map(({ label, count, Icon, href, tone }) => (
          <Link key={label} href={href} className={"panel stat " + tone}>
            <span className="stat-icon">
              <Icon />
            </span>
            <div>
              <h2>{label}</h2>
              <strong>{count}</strong>
            </div>
            <ArrowUpRight className="stat-arrow" />
          </Link>
        ))}
      </section>
      <div className="dashboard-grid">
        <section className="panel overflow-hidden">
          <div className="panel-header">
            <h2 className="panel-heading">My tasks</h2>
            <Link
              href="/tasks"
              className="flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
            >
              View all <ArrowRight size={16} />
            </Link>
          </div>
          <div className="task-tabs">
            {["Upcoming", "Overdue", "Completed"].map((label) => (
              <button key={label} aria-pressed={tab === label} onClick={() => setTab(label)}>
                {label}
                {label === "Overdue" && !!late.length && <span>{late.length}</span>}
              </button>
            ))}
          </div>
          <TaskTable
            compact
            tasks={visible.slice(0, 5)}
            emptyText={
              tab === "Upcoming"
                ? "No upcoming tasks."
                : tab === "Overdue"
                  ? "No overdue tasks."
                  : "No completed tasks yet."
            }
          />
        </section>
        <ProgressChart tasks={tasks} />
      </div>
    </div>
  );
}
