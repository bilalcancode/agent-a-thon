"use client";

import { useState } from "react";
import type { RunView } from "@/lib/bid/run-view";
import type { Stage } from "@/lib/bid/state";
import { cn } from "@/lib/ui/cn";
import { DecisionView } from "./pack/decision-view";
import { EstimateView } from "./pack/estimate-view";
import { RedTeamView } from "./pack/redteam-view";
import { RequirementsView } from "./pack/requirements-view";
import { ResearchView } from "./pack/research-view";
import { SolutionView } from "./pack/solution-view";

const TABS = [
  { id: "decision", label: "Decision", ready: (v: RunView) => Boolean(v.outputs.decision) },
  {
    id: "requirements",
    label: "Compliance matrix",
    ready: (v: RunView) => Boolean(v.outputs.analysis),
  },
  { id: "solution", label: "Solution", ready: (v: RunView) => Boolean(v.outputs.solution) },
  { id: "estimate", label: "Estimate", ready: (v: RunView) => Boolean(v.outputs.plan) },
  { id: "redteam", label: "Red team", ready: (v: RunView) => Boolean(v.outputs.reviews?.length) },
  { id: "research", label: "Research", ready: (v: RunView) => v.outputs.research !== undefined },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** Which tab to show when a stage delivers, while the reader hasn't taken over. */
const FOLLOW: Record<Stage, TabId> = {
  analyze: "requirements",
  design: "solution",
  review: "redteam",
  revise: "solution",
  decide: "decision",
};

export function BidPack({ view }: { view: RunView }) {
  // The reader's own choice wins; until then, follow the newest deliverable.
  // The parent remounts this component for each run, which resets the choice.
  const [chosen, setChosen] = useState<TabId | null>(null);
  const lastStage = view.completed.at(-1);
  const followed: TabId =
    view.status === "done" ? "decision" : lastStage ? FOLLOW[lastStage] : "requirements";
  const tab = chosen ?? followed;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        role="tablist"
        aria-label="Bid pack"
        className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-4 [scrollbar-width:none]"
      >
        {TABS.map((t) => {
          const ready = t.ready(view);
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={active}
              aria-controls="bid-pack-panel"
              onClick={() => setChosen(t.id)}
              className={cn(
                "relative flex shrink-0 items-center gap-1.5 px-3 py-3 text-[13px] font-medium transition-colors",
                active ? "text-ink" : "text-muted hover:text-ink-2",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full transition-colors",
                  ready ? "bg-pass" : "bg-line-strong",
                )}
              />
              {t.label}
              {active && (
                <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-ink" />
              )}
            </button>
          );
        })}
      </div>
      <div
        id="bid-pack-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="min-h-0 flex-1 overflow-y-auto px-5 py-6 break-words sm:px-7"
      >
        <div key={tab} className="min-w-0 animate-feed-in">
          {tab === "decision" && <DecisionView outputs={view.outputs} />}
          {tab === "requirements" && <RequirementsView outputs={view.outputs} />}
          {tab === "solution" && <SolutionView outputs={view.outputs} />}
          {tab === "estimate" && <EstimateView outputs={view.outputs} />}
          {tab === "redteam" && <RedTeamView outputs={view.outputs} />}
          {tab === "research" && <ResearchView outputs={view.outputs} />}
        </div>
      </div>
    </div>
  );
}
