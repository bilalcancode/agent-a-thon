"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/ui/cn";

type Status = "checking" | "live" | "replay";

const LABELS: Record<Status, string> = {
  checking: "Checking agents…",
  live: "Live agents online",
  replay: "Recorded runs only",
};

/** Shows whether live agents are available, from `/api/health`. */
export function StatusPill() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then((r) => r.json())
      .then((body: { mode?: string }) => setStatus(body.mode === "live" ? "live" : "replay"))
      .catch(() => {
        if (!controller.signal.aborted) setStatus("replay");
      });
    return () => controller.abort();
  }, []);

  return (
    <span
      className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-medium text-ink-2 ring-1 ring-line"
      role="status"
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "live" && "animate-pulse-dot bg-pass",
          status === "replay" && "bg-caution",
          status === "checking" && "bg-faint",
        )}
      />
      {LABELS[status]}
    </span>
  );
}
