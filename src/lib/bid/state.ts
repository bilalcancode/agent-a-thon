import { z } from "zod";
import { calculateEstimate } from "@/lib/tools/pricing";
import {
  analysisSchema,
  decisionSchema,
  estimatePlanSchema,
  researchSchema,
  reviewSchema,
  solutionSchema,
} from "./schemas";
import type { BidResult } from "./types";
import type { Usage } from "@/lib/agents/types";

/**
 * A bid run is a pipeline of short stages. Each stage is one HTTP request, so no
 * single request comes near the hosting time limit. The run state travels with
 * the client between stages and is re-validated on every request.
 */

export const STAGES = ["analyze", "design", "review", "revise", "decide"] as const;
export type Stage = (typeof STAGES)[number];

/** Revision rounds after the first red-team review. */
export const MAX_REVISIONS = 1;

export const MAX_RFP_CHARS = 40_000;

export const bidStateSchema = z.object({
  title: z.string().min(1).max(200),
  rfpText: z.string().min(200).max(MAX_RFP_CHARS),
  analysis: analysisSchema.optional(),
  /** `null` means research failed and the team continued without it. */
  research: researchSchema.nullable().optional(),
  solution: solutionSchema.optional(),
  plan: estimatePlanSchema.optional(),
  reviews: z
    .array(reviewSchema)
    .max(MAX_REVISIONS + 1)
    .default([]),
  revisions: z.number().int().min(0).max(MAX_REVISIONS).default(0),
  decision: decisionSchema.optional(),
});

export type BidState = z.infer<typeof bidStateSchema>;
export type StagePatch = Partial<Omit<BidState, "title" | "rfpText">>;

export function initialState(title: string, rfpText: string): BidState {
  return { title, rfpText, reviews: [], revisions: 0 };
}

/** The single source of truth for stage order, shared by the browser and the CLI. */
export function nextStage(state: BidState): Stage | null {
  if (state.decision) return null;
  if (!state.analysis) return "analyze";
  if (!state.solution || !state.plan) return "design";
  if (state.reviews.length <= state.revisions) return "review";
  const latest = state.reviews.at(-1);
  if (latest?.verdict === "revise" && state.revisions < MAX_REVISIONS) return "revise";
  return "decide";
}

export function applyPatch(state: BidState, patch: StagePatch): BidState {
  return { ...state, ...patch };
}

/** Assembles the final bid pack once the pipeline has finished. */
export function buildResult(state: BidState, usage: Usage, durationMs: number): BidResult {
  const { analysis, research, solution, plan, decision, reviews, title } = state;
  if (!analysis || !solution || !plan || !decision || reviews.length === 0) {
    throw new Error("Bid run is incomplete");
  }
  return {
    title,
    analysis,
    research: research ?? null,
    solution,
    estimate: { plan, breakdown: calculateEstimate(plan) },
    reviews,
    decision,
    usage,
    durationMs,
  };
}
