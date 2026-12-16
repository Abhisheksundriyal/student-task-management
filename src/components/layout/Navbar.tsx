"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Bell, ChevronDown, Menu, Moon, Search, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAppSelector, useAppDispatch, useToday } from "@/store/hooks";
import { showMenu, showSettings } from "@/store/store";
import { useGetTasksQuery } from "@/features/tasks/api/taskApi";
import { matchesTask, byDeadline, completed, subjectColor } from "@/features/tasks/helpers";
import { formatted, relativeDate } from "@/features/tasks/dates";
import type { Task } from "@/features/tasks/types/task.types";
import SettingsDialog from "./SettingsDialog";

function TaskLinks({ tasks, close }: { tasks: Task[]; close: () => void }) {
  const today = useToday();
  return (
    <div className="max-h-[45vh] overflow-y-auto">
      {tasks.map((task) => (
        <Link
          key={task.id}
          href={"/tasks/" + task.id}
          onClick={close}
          className="flex items-center gap-3 rounded-lg p-3 text-sm hover:bg-accent"
        >
          <span className="subject-dot" style={{ background: subjectColor(task.subject) }} />
          <span className="min-w-0 flex-1 truncate font-medium">{task.title}</span>
          <span className="text-xs text-muted-foreground">{relativeDate(task.dueDate, today)}</span>
        </Link>
      ))}
    </div>
  );
}
export default function Navbar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const title =
    pathname === "/"
      ? "Dashboard"
      : pathname === "/calendar"
        ? "Calendar"
        : pathname === "/tasks/create"
          ? "New task"
          : pathname.endsWith("/edit")
            ? "Edit task"
            : pathname !== "/tasks"
              ? "Task details"
              : params.get("status") === "Completed" && !params.get("subject")
                ? "Completed"
                : "My tasks";
  const { name, today } = useAppSelector((s) => s.workspace);
  const dispatch = useAppDispatch();
  const { theme, setTheme } = useTheme();
  const { data: tasks = [] } = useGetTasksQuery();
  const [searchOpen, setSearchOpen] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const reminders = tasks.filter((t) => !completed(t) && t.dueDate <= today).sort(byDeadline);
  const results = tasks.filter((t) => matchesTask(t, query)).sort(byDeadline);
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  return (
    <header className="navbar">
      <button
        className="pr-1 lg:hidden"
        aria-label="Open navigation"
        onClick={() => dispatch(showMenu(true))}
      >
        <Menu size={21} />
      </button>
      <div className="mr-auto shrink-0">
        <h1>{title}</h1>
        <p>
          {formatted(today, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
        </p>
      </div>
      <button
        className="search-trigger"
        aria-label="Search tasks"
        onClick={() => {
          setQuery("");
          setSearchOpen(true);
        }}
      >
        <Search size={18} />
        <span className="hidden sm:block">Search tasks...</span>
        <kbd className="ml-auto hidden md:block">⌘ K</kbd>
      </button>
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="gap-3 p-4">
          <DialogTitle className="sr-only">Search tasks</DialogTitle>
          <DialogDescription className="sr-only">
            Search by task name, subject or description. Press Enter to view all results.
          </DialogDescription>
          <form
            className="mr-5 flex items-center gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setSearchOpen(false);
              router.push("/tasks?q=" + encodeURIComponent(query.trim()));
            }}
          >
            <Search size={19} />
            <input
              aria-label="Search by task or subject"
              className="w-full py-1 outline-none"
              placeholder="Search by task or subject..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </form>
          <div className="border-t pt-2">
            {results.length ? (
              <TaskLinks tasks={results} close={() => setSearchOpen(false)} />
            ) : (
              <p className="py-5 text-center text-sm text-muted-foreground">No matching tasks</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <button
        aria-label="Toggle dark mode"
        className="round-control"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      >
        <Moon size={19} className="dark:hidden" />
        <Sun size={19} className="hidden dark:block" />
      </button>
      <Popover open={showAlerts} onOpenChange={setShowAlerts}>
        <PopoverTrigger asChild>
          <button aria-label="Deadline reminders" className="round-control relative">
            <Bell size={19} />
            {!!reminders.length && <span className="alert-dot" />}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[min(360px,92vw)] p-2" align="end">
          <h2 className="p-3 font-semibold">Due today or overdue</h2>
          {reminders.length ? (
            <TaskLinks tasks={reminders} close={() => setShowAlerts(false)} />
          ) : (
            <p className="p-3 text-sm text-muted-foreground">You’re caught up!</p>
          )}
        </PopoverContent>
      </Popover>
      <button
        className="profile-trigger"
        aria-label="Profile settings"
        onClick={() => dispatch(showSettings(true))}
      >
        <span className="avatar" />
        <span className="hidden min-w-0 text-left xl:block">
          <strong className="block max-w-32 truncate font-semibold">{name}</strong>
          <small className="text-muted-foreground">Student</small>
        </span>
        <ChevronDown size={15} className="ml-2 hidden xl:block" />
      </button>
      <SettingsDialog />
    </header>
  );
}
