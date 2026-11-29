import type { BidEvent } from "./types";

/**
 * Replay timing. A real run takes ~6 minutes, mostly waiting on the model; a
 * replay keeps the rhythm but caps each pause so the whole run plays in ~1.5 min.
 */
export const REPLAY_SPEEDS = [1, 2, 4] as const;
export type ReplaySpeed = (typeof REPLAY_SPEEDS)[number];

/** Longest pause between two events at 1×, so long model calls still feel like work. */
const MAX_GAP_MS = 2_200;
/** Shortest pause, so bursts of parallel tool calls appear one by one. */
const MIN_GAP_MS = 140;

/** Pauses after key moments, so a viewer can take them in before the run moves on. */
const HOLD_AFTER_MS: Partial<Record<BidEvent["type"], number>> = {
  revision_request: 3_500, // the red team sending work back is the moment to see
  stage_result: 1_200, // a results tab has just filled in
};

/** Delay before each event, in ms at 1×. The first event plays immediately. */
export function replayDelays(events: readonly BidEvent[]): number[] {
  return events.map((event, i) => {
    if (i === 0) return 0;
    const previous = events[i - 1];
    const gap = Math.min(Math.max(event.at - previous.at, MIN_GAP_MS), MAX_GAP_MS);
    return Math.max(gap, HOLD_AFTER_MS[previous.type] ?? 0);
  });
}
