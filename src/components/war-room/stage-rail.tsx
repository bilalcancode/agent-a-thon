import { Check, RotateCcw } from "lucide-react";
import type { RunView } from "@/lib/bid/run-view";
import type { Stage } from "@/lib/bid/state";
import { cn } from "@/lib/ui/cn";

type StepState = "pending" | "active" | "done" | "skipped";

const STEPS: { label: string; stage: Stage; occurrence: number }[] = [
  { label: "Analyze", stage: "analyze", occurrence: 1 },
  { label: "Design", stage: "design", occurrence: 1 },
  { label: "Review", stage: "review", occurrence: 1 },
  { label: "Revise", stage: "revise", occurrence: 1 },
  { label: "Re-review", stage: "review", occurrence: 2 },
  { label: "Decide", stage: "decide", occurrence: 1 },
];

function stepState(view: RunView, stage: Stage, occurrence: number): StepState {
  const done = view.completed.filter((s) => s === stage).length;
  if (done >= occurrence) return "done";
  const running = view.status === "running" && view.stage === stage && done === occurrence - 1;
  if (running) return "active";
  // The revision loop only runs if the first review asks for changes.
  const decided = view.completed.includes("decide") || view.stage === "decide";
  if (decided && (stage === "revise" || occurrence === 2)) return "skipped";
  return "pending";
}

export function StageRail({ view }: { view: RunView }) {
  return (
    <ol
      className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none]"
      aria-label="Run progress"
    >
      {STEPS.map((step, i) => {
        const state = stepState(view, step.stage, step.occurrence);
        const loop = step.stage === "revise" || step.occurrence === 2;
        return (
          <li key={step.label} className="flex shrink-0 items-center gap-1">
            {i > 0 && (
              <span
                aria-hidden
                className={cn(
                  "h-px w-4 sm:w-6",
                  state === "pending" ? "bg-line-strong" : "bg-ink/40",
                )}
              />
            )}
            <span
              aria-current={state === "active" ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition-colors",
                state === "pending" && "text-muted ring-line",
                state === "active" &&
                  (loop
                    ? "bg-danger-soft text-danger ring-danger/25"
                    : "bg-accent-soft text-accent ring-accent/25"),
                state === "done" && "bg-ink text-paper ring-ink",
                state === "skipped" && "text-faint line-through ring-line",
              )}
            >
              {state === "done" && <Check className="size-3" strokeWidth={2.5} />}
              {state === "active" && (
                <span
                  className={cn(
                    "size-1.5 animate-pulse-dot rounded-full",
                    loop ? "bg-danger" : "bg-accent",
                  )}
                />
              )}
              {state === "pending" && loop && <RotateCcw className="size-3" />}
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
