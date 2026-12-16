"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CircleCheckBig,
  LayoutDashboard,
  ListChecks,
  PanelLeft,
  Settings2,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { showMenu, showSettings, toggleSidebar } from "@/store/store";
import { useGetTasksQuery } from "@/features/tasks/api/taskApi";
import { subjectList, subjectColor } from "@/features/tasks/helpers";
import { cn } from "@/lib/utils";
import useFocusTimer from "./useFocusTimer";

export default function Sidebar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const { data: tasks = [] } = useGetTasksQuery();
  const { menuOpen, collapsed } = useAppSelector((state) => state.workspace);
  const dispatch = useAppDispatch();
  const timer = useFocusTimer();
  const close = () => dispatch(showMenu(false));
  const subject = pathname === "/tasks" ? params.get("subject") : null;
  const done = pathname === "/tasks" && params.get("status") === "Completed" && !subject;
  const items = [
    { text: "Dashboard", icon: LayoutDashboard, url: "/", active: pathname === "/" },
    {
      text: "My tasks",
      icon: ListChecks,
      url: "/tasks",
      active: pathname.startsWith("/tasks") && !done && !subject,
    },
    { text: "Calendar", icon: CalendarDays, url: "/calendar", active: pathname === "/calendar" },
    { text: "Completed", icon: CircleCheckBig, url: "/tasks?status=Completed", active: done },
  ];
  const content = (
    <>
      <div className="brand">
        <Link
          href="/"
          onClick={close}
          className="flex items-center gap-2.5"
          aria-label="Studyflow dashboard"
        >
          <span className="brand-mark" />
          <span className="expanded">Studyflow</span>
        </Link>
        <button
          className="collapse-control hidden rounded-lg p-1.5 text-muted-foreground hover:bg-muted lg:block"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => dispatch(toggleSidebar())}
        >
          <PanelLeft size={18} />
        </button>
      </div>
      <nav aria-label="Workspace">
        <h2 className="section-label expanded">Workspace</h2>
        {items.map(({ text, url, icon: Icon, active }) => (
          <Link
            key={text}
            href={url}
            onClick={close}
            aria-label={text}
            title={text}
            aria-current={active ? "page" : undefined}
            className="nav-link"
          >
            <Icon />
            <span className="expanded">{text}</span>
          </Link>
        ))}
      </nav>
      {!!tasks.length && (
        <nav aria-label="Subjects" className="subject-nav expanded">
          <h2 className="section-label">Subjects</h2>
          {subjectList(tasks).map((name) => (
            <Link
              href={"/tasks?subject=" + encodeURIComponent(name)}
              onClick={close}
              className="nav-link"
              aria-current={subject === name ? "page" : undefined}
              key={name}
            >
              <span className="subject-dot" style={{ background: subjectColor(name) }} />
              <span className="truncate">{name}</span>
            </Link>
          ))}
        </nav>
      )}
      <div className="mt-auto pt-3">
        <div className="expanded">{timer}</div>
        <button
          className="nav-link w-full"
          aria-label="Settings"
          onClick={() => {
            close();
            dispatch(showSettings(true));
          }}
        >
          <Settings2 />
          <span className="expanded">Settings</span>
        </button>
      </div>
    </>
  );
  return (
    <>
      <aside className={cn("sidebar desktop-sidebar", collapsed && "collapsed")}>{content}</aside>
      <Sheet open={menuOpen} onOpenChange={(open) => dispatch(showMenu(open))}>
        <SheetContent side="left" className="sidebar gap-0">
          <SheetTitle className="sr-only">Studyflow</SheetTitle>
          <SheetDescription className="sr-only">
            Workspace navigation and focus timer
          </SheetDescription>
          {content}
        </SheetContent>
      </Sheet>
    </>
  );
}
