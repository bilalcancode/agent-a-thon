import type { AgentEvent, Usage } from "@/lib/agents/types";
import type { EstimateBreakdown } from "@/lib/tools/pricing";
import type { Analysis, Decision, EstimatePlan, Research, Review, Solution } from "./schemas";
import type { Stage, StagePatch } from "./state";

/** The complete bid pack a run produces. */
export interface BidResult {
  title: string;
  analysis: Analysis;
  /** Null when research failed; the team continues without it. */
  research: Research | null;
  solution: Solution;
  estimate: { plan: EstimatePlan; breakdown: EstimateBreakdown };
  /** One review per round; the last one is the final score. */
  reviews: Review[];
  decision: Decision;
  usage: Usage;
  durationMs: number;
}

export type StageStartEvent = { type: "stage_start"; at: number; stage: Stage };
export type StageResultEvent = {
  type: "stage_result";
  at: number;
  stage: Stage;
  patch: StagePatch;
  usage: Usage;
};
export type RunResultEvent = { type: "run_result"; at: number; result: BidResult };

/** Everything streamed to the UI for a bid run. */
export type BidEvent = AgentEvent | StageStartEvent | StageResultEvent | RunResultEvent;
