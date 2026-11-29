import type { z } from "zod";
import type { ModelTier } from "@/lib/llm/client";

/** Stable identifiers for every agent on the bid team. */
export type AgentId =
  | "orchestrator"
  | "analyst"
  | "researcher"
  | "architect"
  | "estimator"
  | "redteam"
  | "advisor"
  | "probe";

/** Token and cost figures for one LLM call, read from the LiteLLM gateway. */
export interface Usage {
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
}

/**
 * Everything the UI can see. Each event is serialisable so a run can be
 * streamed live, recorded to JSON, and replayed later with the same UI.
 */
export type AgentEvent =
  | { type: "run_start"; runId: string; at: number; title: string; mode: "live" | "replay" }
  | { type: "agent_start"; at: number; agent: AgentId; task: string }
  | { type: "thought"; at: number; agent: AgentId; text: string }
  | {
      type: "tool_call";
      at: number;
      agent: AgentId;
      callId: string;
      tool: string;
      label: string;
      args: unknown;
    }
  | {
      type: "tool_result";
      at: number;
      agent: AgentId;
      callId: string;
      tool: string;
      ok: boolean;
      summary: string;
    }
  | { type: "agent_output"; at: number; agent: AgentId; output: unknown; usage: Usage }
  | { type: "handoff"; at: number; from: AgentId; to: AgentId; reason: string }
  | {
      type: "revision_request";
      at: number;
      from: AgentId;
      to: AgentId;
      round: number;
      issues: string[];
    }
  | { type: "run_done"; at: number; usage: Usage; durationMs: number }
  | { type: "error"; at: number; agent?: AgentId; message: string };

/** Distributes `Omit` over the union so each event keeps its own fields. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** An event before the runtime stamps it with a timestamp. */
export type AgentEventInput = DistributiveOmit<AgentEvent, "at">;

export type Emit = (event: AgentEventInput) => void;

/** Shared, per-run context passed to every agent and tool. */
export interface RunContext {
  emit: Emit;
  signal: AbortSignal;
  /** The RFP text, so tools can search it. */
  rfpText: string;
  /** Running total for the whole run. */
  usage: Usage;
}

export interface ToolDefinition<TArgs extends z.ZodType = z.ZodType> {
  name: string;
  description: string;
  parameters: TArgs;
  /** Short human label for the activity feed, e.g. `Searching Wikipedia for "NHS"`. */
  label: (args: z.infer<TArgs>) => string;
  execute: (args: z.infer<TArgs>, ctx: RunContext) => Promise<ToolResult>;
}

export interface ToolResult {
  /** Sent back to the model. */
  content: string;
  /** One line shown in the activity feed. */
  summary: string;
  ok: boolean;
}

export interface AgentDefinition<TOutput extends z.ZodType = z.ZodType> {
  id: AgentId;
  name: string;
  tier: ModelTier;
  systemPrompt: string;
  tools: ToolDefinition[];
  output: TOutput;
  /** Hard cap on model turns, so a confused agent can't burn the budget. */
  maxTurns?: number;
  maxTokens?: number;
}
