import "server-only";
import type { AgentId } from "@/lib/agents/types";
import type { BidEvent, BidResult } from "@/lib/bid/types";
import { rosterEntry } from "@/lib/bid/roster";
import { SAMPLE_RFPS } from "@/lib/samples";
import { DECISION_LABEL } from "@/lib/ui/format";
import crestline from "@/data/recordings/crestline-loan-origination.json";
import harbor from "@/data/recordings/harbor-county-permits.json";
import meridian from "@/data/recordings/meridian-patient-access.json";

/** A real, recorded run of the bid team, replayed when live agents aren't used. */
export interface Recording {
  sampleId: string;
  events: BidEvent[];
}

const RECORDINGS: Record<string, Recording> = Object.fromEntries(
  [harbor, meridian, crestline].map((r) => [r.sampleId, r as unknown as Recording]),
);

export function getRecording(sampleId: string): Recording | undefined {
  return RECORDINGS[sampleId];
}

/**
 * Events as sent to the browser for replay. Each agent's full output is already in
 * the stage results, so the duplicate copy is dropped to keep the page light.
 */
export function clientEvents(sampleId: string): BidEvent[] | undefined {
  return getRecording(sampleId)?.events.map((e) =>
    e.type === "agent_output" ? { ...e, output: null } : e,
  );
}

export interface RecordingSummary {
  costUsd: number;
  scores: number[];
  decision: BidResult["decision"]["decision"];
  winProbability: number;
  totalUsd: number;
  durationSec: number;
  toolCalls: number;
  requirements: number;
}

function resultOf(recording: Recording): BidResult | undefined {
  const event = recording.events.find((e) => e.type === "run_result");
  return event?.type === "run_result" ? event.result : undefined;
}

/** Headline numbers from a recorded run, shown on the sample cards. */
export function summarize(sampleId: string): RecordingSummary | undefined {
  const recording = getRecording(sampleId);
  const result = recording && resultOf(recording);
  if (!recording || !result) return undefined;
  return {
    costUsd: result.usage.costUsd,
    scores: result.reviews.map((r) => r.overall_score),
    decision: result.decision.decision,
    winProbability: result.decision.win_probability_pct,
    totalUsd: result.estimate.breakdown.total,
    durationSec: Math.round(result.durationMs / 1000),
    toolCalls: recording.events.filter((e) => e.type === "tool_call").length,
    requirements: result.analysis.requirements.length,
  };
}

export interface FeedLine {
  agent: AgentId;
  kind: "tool" | "handoff" | "revision" | "done";
  text: string;
}

/** A short, representative slice of real agent activity for the hero ticker. */
export function heroFeed(sampleId: string, limit = 14): FeedLine[] {
  const recording = getRecording(sampleId);
  if (!recording) return [];
  const lines: FeedLine[] = [];
  const seenTools = new Map<AgentId, number>();

  for (const e of recording.events) {
    if (e.type === "tool_call") {
      // At most two tool calls per agent keeps the ticker varied.
      const count = seenTools.get(e.agent) ?? 0;
      if (count >= 2) continue;
      seenTools.set(e.agent, count + 1);
      lines.push({ agent: e.agent, kind: "tool", text: e.label });
    } else if (e.type === "handoff") {
      const to = rosterEntry(e.to)?.short ?? e.to;
      lines.push({ agent: e.from, kind: "handoff", text: `→ ${to}: ${e.reason}` });
    } else if (e.type === "revision_request") {
      const to = rosterEntry(e.to)?.short ?? e.to;
      lines.push({
        agent: "redteam",
        kind: "revision",
        text: `Sent back to ${to}: ${e.issues[0]}`,
      });
    } else if (e.type === "run_result") {
      const { decision, reviews } = e.result;
      lines.push({
        agent: "advisor",
        kind: "done",
        text: `${DECISION_LABEL[decision.decision]} · score ${reviews.map((r) => r.overall_score).join(" → ")} · ${decision.win_probability_pct}% win`,
      });
    }
  }
  // Keep the opening and the outcome; trim the middle evenly.
  if (lines.length <= limit) return lines;
  const head = lines.slice(0, Math.ceil((limit - 1) / 2));
  const tail = lines.slice(-(limit - head.length));
  return [...head, ...tail];
}

/** Aggregate stats across every recording, for the landing page. */
export function overallStats() {
  const summaries = SAMPLE_RFPS.map((s) => summarize(s.id)).filter((s): s is RecordingSummary =>
    Boolean(s),
  );
  const avg = (f: (s: RecordingSummary) => number) =>
    summaries.reduce((t, s) => t + f(s), 0) / Math.max(summaries.length, 1);
  return {
    avgMinutes: Math.round(avg((s) => s.durationSec) / 60),
    avgToolCalls: Math.round(avg((s) => s.toolCalls)),
    avgScoreGain: Math.round(avg((s) => (s.scores.at(-1) ?? 0) - (s.scores[0] ?? 0))),
  };
}
