import type { Task } from "./types/task.types";
import { priorities } from "./schemas/taskSchema";

const subjects = new Map([
  ["Mathematics", "#9072ec"],
  ["Computer Science", "#598ff2"],
  ["Physics", "#f59c4e"],
  ["English", "#2fbb92"],
  ["Design", "#ee779c"],
]);

export const defaultSubjects = Array.from(subjects.keys());
export function subjectColor(subject: string) {
  return (
    subjects.get(subject) ??
    "hsl(" + Array.from(subject).reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0) + " 65% 58%)"
  );
}

export function subjectList(tasks: Task[]) {
  const used = new Set(tasks.map((task) => task.subject));
  return [
    ...defaultSubjects.filter((subject) => used.has(subject)),
    ...Array.from(used)
      .filter((subject) => !subjects.has(subject))
      .sort(),
  ];
}

export function completed(task: Task) {
  return task.status === "Completed";
}
export function overdue(task: Task, today: string) {
  return !completed(task) && task.dueDate < today;
}
export function byDeadline(a: Task, b: Task) {
  return (
    Number(completed(a)) - Number(completed(b)) ||
    a.dueDate.localeCompare(b.dueDate) ||
    priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
  );
}

export function matchesTask(task: Task, text: string) {
  const term = text.trim().toLowerCase();
  return [task.title, task.subject, task.description].some((field) =>
    field.toLowerCase().includes(term),
  );
}
