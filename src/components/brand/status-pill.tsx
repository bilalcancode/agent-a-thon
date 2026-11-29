"use client";

import { useAvailability, type Availability } from "@/lib/client/use-availability";
import { cn } from "@/lib/ui/cn";

const LABELS: Record<Availability, string> = {
  checking: "Checking agents…",
  live: "Live agents online",
  replay: "Recorded runs only",
};

/** Shows whether live agents are available. */
export function StatusPill() {
  const status = useAvailability();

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
