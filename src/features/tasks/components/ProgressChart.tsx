"use client";

import { useState } from "react";
import Link from "next/link";
import { useToday } from "@/store/hooks";
import { inPeriod } from "../dates";
import type { Task } from "../types/task.types";
import { Choice } from "./TaskControls";

const categories = [
  { label: "Completed", color: "#21a17e" },
  { label: "In progress", color: "#f9ac52" },
  { label: "To do", color: "#8b81e8" },
];

export default function ProgressChart({ tasks }: { tasks: Task[] }) {
  const [period, setPeriod] = useState("All time");
  const today = useToday();
  const selected = tasks.filter((t) => inPeriod(t.dueDate, today, period));
  const total = selected.length;
  const segments = categories.map((group) => ({
    ...group,
    count: selected.filter((t) => t.status === group.label).length,
  }));
  const percent = total ? Math.round((segments[0].count / total) * 100) : 0;
  return (
    <section className="panel progress-panel">
      <div className="panel-header">
        <h2 className="panel-heading">Task progress</h2>
        <Choice
          label="Progress by due date"
          value={period}
          options={["All time", "This week", "This month"]}
          onChange={setPeriod}
          className="gap-1.5 rounded-full border-border px-3 text-xs font-medium shadow-none data-[size=default]:h-8"
        />
      </div>
      <div className="chart-content">
        <div className="ring-chart">
          <svg viewBox="0 0 120 120" aria-hidden="true" className="-rotate-90">
            <circle cx="60" cy="60" r="50" stroke="var(--muted)" strokeWidth="12" fill="none" />
            {!!total &&
              segments.map(({ label, color, count }, i) => {
                const length = (count / total) * 100;
                const start =
                  (segments.slice(0, i).reduce((sum, segment) => sum + segment.count, 0) / total) *
                  100;
                const gap = count === total ? 0 : Math.min(1.2, length / 3);
                return count ? (
                  <circle
                    key={label}
                    cx="60"
                    cy="60"
                    r="50"
                    pathLength="100"
                    fill="none"
                    stroke={color}
                    strokeWidth="12"
                    strokeDasharray={length - gap + " " + (100 - length + gap)}
                    strokeDashoffset={-start - gap / 2}
                  />
                ) : null;
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <strong>{percent}%</strong>
            <span>{total ? "Completed" : "No tasks"}</span>
          </div>
        </div>
        <ul className="chart-legend">
          {segments.map(({ label, count, color }) => (
            <li key={label}>
              <Link
                href={
                  "/tasks?" +
                  new URLSearchParams({
                    status: label,
                    ...(period === "All time" ? {} : { period }),
                  })
                }
              >
                <span className="subject-dot" style={{ background: color }} />
                {label}
                <strong className="ml-auto font-semibold">{count}</strong>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
