"use client";

import { Pause, Play, RotateCcw, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const session = 25 * 60;

export default function useFocusTimer() {
  const [remaining, setRemaining] = useState(session);
  const [end, setEnd] = useState<number | null>(null);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => {
      const next = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0) {
        setEnd(null);
        setRemaining(session);
        toast.success("Focus session complete. Time for a break!");
      }
    }, 250);
    return () => clearInterval(id);
  }, [end]);

  const clock = [Math.floor(remaining / 60), remaining % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (
    <div className="focus-box">
      <div className="flex items-center gap-2 text-[13px] font-semibold">
        <Timer size={17} />
        Focus timer
        <button
          onClick={() => {
            setEnd(null);
            setRemaining(session);
          }}
          aria-label="Reset focus timer"
          className="ml-auto rounded-md p-1 hover:bg-primary/10"
        >
          <RotateCcw size={15} />
        </button>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span role="timer" className="text-[30px] font-semibold tracking-tight tabular-nums">
          {clock}
        </span>
        <button
          className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground transition hover:scale-105"
          aria-label={end ? "Pause focus timer" : "Start focus timer"}
          onClick={() => setEnd(end ? null : Date.now() + remaining * 1000)}
        >
          {end ? (
            <Pause size={15} fill="currentColor" />
          ) : (
            <Play size={15} fill="currentColor" className="ml-0.5" />
          )}
        </button>
      </div>
    </div>
  );
}
