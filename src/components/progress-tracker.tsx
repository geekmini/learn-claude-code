"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "claude-code-progress";

export function useProgress() {
  const [completed, setCompleted] = useState<Set<number>>(new Set());

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      setCompleted(new Set(JSON.parse(stored) as number[]));
    }
  }, []);

  function toggle(phaseId: number) {
    setCompleted((prev) => {
      const next = new Set(prev);
      if (next.has(phaseId)) {
        next.delete(phaseId);
      } else {
        next.add(phaseId);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      return next;
    });
  }

  return { completed, toggle };
}

export function ProgressBar({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-sm text-muted-foreground font-mono tabular-nums min-w-[4ch] text-right">
        {pct}%
      </span>
    </div>
  );
}
