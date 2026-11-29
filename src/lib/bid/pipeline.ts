import type { Usage } from "@/lib/agents/types";
import { addUsage, emptyUsage } from "@/lib/agents/usage";
import { applyPatch, buildResult, initialState, nextStage } from "./state";
import type { BidState, Stage, StagePatch } from "./state";
import type { BidEvent, BidResult } from "./types";

/** Runs one stage somewhere (in-process for the CLI, over HTTP for the browser). */
export type StageExecutor = (
  stage: Stage,
  state: BidState,
) => Promise<{ patch: StagePatch; usage: Usage }>;

/**
 * Drives a bid run stage by stage until the advisor has decided.
 * The executor is responsible for streaming each stage's own events to `onEvent`.
 */
export async function runPipeline(options: {
  title: string;
  rfpText: string;
  mode: "live" | "replay";
  execute: StageExecutor;
  onEvent: (event: BidEvent) => void;
}): Promise<BidResult> {
  const started = Date.now();
  const usage = emptyUsage();
  let state = initialState(options.title, options.rfpText);

  options.onEvent({
    type: "run_start",
    at: started,
    runId: crypto.randomUUID(),
    title: options.title,
    mode: options.mode,
  });

  for (let stage = nextStage(state); stage; stage = nextStage(state)) {
    const { patch, usage: stageUsage } = await options.execute(stage, state);
    state = applyPatch(state, patch);
    addUsage(usage, stageUsage);
  }

  const durationMs = Date.now() - started;
  const result = buildResult(state, usage, durationMs);
  options.onEvent({ type: "run_result", at: Date.now(), result });
  options.onEvent({ type: "run_done", at: Date.now(), usage, durationMs });
  return result;
}
