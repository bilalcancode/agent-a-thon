import type { AgentId, Usage } from "@/lib/agents/types";
import { addUsage, emptyUsage } from "@/lib/agents/usage";
import type { Stage, StagePatch } from "./state";
import type { BidEvent, BidResult } from "./types";

/**
 * Everything the war-room UI renders, derived from the event stream by a pure
 * reducer. Live runs and replays feed the same reducer, so they look identical.
 */

export type TeamAgentId = Exclude<AgentId, "orchestrator" | "probe">;
export const TEAM: readonly TeamAgentId[] = [
  "analyst",
  "researcher",
  "architect",
  "estimator",
  "redteam",
  "advisor",
];

export type AgentStatus = "waiting" | "working" | "revising" | "done" | "failed";

export interface AgentView {
  status: AgentStatus;
  /** What the agent is doing right now, e.g. its latest tool call. */
  activity?: string;
  toolCalls: number;
  costUsd: number;
  /** How many times the agent has finished (2 after a revision). */
  runs: number;
}

export type FeedItem =
  | { id: number; kind: "stage"; stage: Stage; round: number; at: number }
  | { id: number; kind: "thought"; agent: AgentId; text: string; at: number }
  | {
      id: number;
      kind: "tool";
      agent: AgentId;
      callId: string;
      label: string;
      status: "running" | "ok" | "failed";
      summary?: string;
      at: number;
    }
  | { id: number; kind: "handoff"; from: AgentId; to: AgentId; reason: string; at: number }
  | {
      id: number;
      kind: "revision";
      from: AgentId;
      to: AgentId;
      round: number;
      issues: string[];
      at: number;
    }
  | { id: number; kind: "agent_done"; agent: AgentId; costUsd: number; at: number }
  | { id: number; kind: "error"; agent?: AgentId; message: string; at: number }
  | { id: number; kind: "finish"; result: BidResult; at: number };

/** Stage outputs accumulated as they arrive (a partial BidState). */
export type BidOutputs = StagePatch;

export interface RunView {
  status: "idle" | "running" | "done" | "failed";
  mode: "live" | "replay";
  title: string;
  startedAt?: number;
  endedAt?: number;
  /** Timestamp of the latest event, for an elapsed-time clock that also works in replays. */
  lastAt?: number;
  stage?: Stage;
  /** Completed stages in order; "review" appears twice after a revision. */
  completed: Stage[];
  agents: Record<TeamAgentId, AgentView>;
  feed: FeedItem[];
  outputs: BidOutputs;
  usage: Usage;
  toolCalls: number;
  result?: BidResult;
  error?: string;
}

export function initialView(title: string, mode: RunView["mode"]): RunView {
  return {
    status: "idle",
    mode,
    title,
    completed: [],
    agents: Object.fromEntries(
      TEAM.map((id) => [id, { status: "waiting", toolCalls: 0, costUsd: 0, runs: 0 }]),
    ) as Record<TeamAgentId, AgentView>,
    feed: [],
    outputs: {},
    usage: emptyUsage(),
    toolCalls: 0,
  };
}

function isTeam(id: AgentId): id is TeamAgentId {
  return (TEAM as readonly AgentId[]).includes(id);
}

function updateAgent(view: RunView, id: AgentId, patch: Partial<AgentView>): RunView["agents"] {
  if (!isTeam(id)) return view.agents;
  return { ...view.agents, [id]: { ...view.agents[id], ...patch } };
}

/** Applies one event. Pure: returns a new view and never mutates the old one. */
export function reduceView(view: RunView, event: BidEvent): RunView {
  const next: RunView = { ...view, lastAt: event.at };
  const id = view.feed.length;
  const push = (item: FeedItem) => (next.feed = [...view.feed, item]);

  switch (event.type) {
    case "run_start":
      return {
        ...next,
        status: "running",
        // The view's own mode wins: a replayed recording still says "live" in its events.
        title: event.title,
        startedAt: event.at,
      };

    case "stage_start": {
      const round = view.completed.filter((s) => s === event.stage).length + 1;
      push({ id, kind: "stage", stage: event.stage, round, at: event.at });
      return { ...next, stage: event.stage };
    }

    case "stage_result":
      // Cost is counted per agent (below) so the meter moves as each one finishes.
      return {
        ...next,
        completed: [...view.completed, event.stage],
        outputs: { ...view.outputs, ...event.patch },
      };

    case "agent_start": {
      if (!isTeam(event.agent)) return next;
      const agent = view.agents[event.agent];
      next.agents = updateAgent(view, event.agent, {
        status: agent.runs > 0 ? "revising" : "working",
        activity: agent.runs > 0 ? "Revising after red-team review" : "Thinking…",
      });
      return next;
    }

    case "thought":
      push({ id, kind: "thought", agent: event.agent, text: event.text, at: event.at });
      next.agents = updateAgent(view, event.agent, { activity: event.text });
      return next;

    case "tool_call":
      push({
        id,
        kind: "tool",
        agent: event.agent,
        callId: event.callId,
        label: event.label,
        status: "running",
        at: event.at,
      });
      next.toolCalls = view.toolCalls + 1;
      if (isTeam(event.agent)) {
        next.agents = updateAgent(view, event.agent, {
          activity: event.label,
          toolCalls: view.agents[event.agent].toolCalls + 1,
        });
      }
      return next;

    case "tool_result":
      next.feed = view.feed.map((item) =>
        item.kind === "tool" && item.callId === event.callId
          ? { ...item, status: event.ok ? "ok" : "failed", summary: event.summary }
          : item,
      );
      return next;

    case "agent_output": {
      next.usage = { ...view.usage };
      addUsage(next.usage, event.usage);
      push({
        id,
        kind: "agent_done",
        agent: event.agent,
        costUsd: event.usage.costUsd,
        at: event.at,
      });
      if (isTeam(event.agent)) {
        const agent = view.agents[event.agent];
        next.agents = updateAgent(view, event.agent, {
          status: "done",
          activity: "Finished",
          runs: agent.runs + 1,
          costUsd: agent.costUsd + event.usage.costUsd,
        });
      }
      return next;
    }

    case "handoff":
      push({
        id,
        kind: "handoff",
        from: event.from,
        to: event.to,
        reason: event.reason,
        at: event.at,
      });
      return next;

    case "revision_request":
      push({
        id,
        kind: "revision",
        from: event.from,
        to: event.to,
        round: event.round,
        issues: event.issues,
        at: event.at,
      });
      next.agents = updateAgent(view, event.to, { activity: "Sent back by the Red Team" });
      return next;

    case "error":
      push({ id, kind: "error", agent: event.agent, message: event.message, at: event.at });
      if (event.agent) {
        next.agents = updateAgent(view, event.agent, { status: "failed", activity: event.message });
        return next;
      }
      return stopView(next, event.message, event.at);

    case "run_result":
      push({ id, kind: "finish", result: event.result, at: event.at });
      return { ...next, result: event.result };

    case "run_done":
      return { ...next, status: "done", endedAt: event.at, usage: event.usage };
  }
}

/** Marks a run as failed from outside the stream (network errors, rate limits). */
export function failView(view: RunView, message: string): RunView {
  return stopView(view, message, Date.now());
}

/**
 * Ends a run early. Agents that were mid-task are marked stopped and any tool call
 * still spinning is closed, so nothing on screen claims to be working any more.
 */
function stopView(view: RunView, message: string, at: number): RunView {
  const agents = { ...view.agents };
  for (const id of TEAM) {
    const agent = agents[id];
    if (agent.status === "working" || agent.status === "revising") {
      agents[id] = { ...agent, status: "failed", activity: "Stopped before finishing" };
    }
  }
  const feed = view.feed.map((item) =>
    item.kind === "tool" && item.status === "running"
      ? { ...item, status: "failed" as const }
      : item,
  );
  return { ...view, agents, feed, status: "failed", error: message, endedAt: at };
}
