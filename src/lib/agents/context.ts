import "server-only";
import { emptyUsage } from "@/lib/llm/usage";
import type { AgentEvent, RunContext } from "./types";

/** Creates a run context whose `emit` stamps each event with a timestamp before forwarding it. */
export function createRunContext(options: {
  rfpText: string;
  signal: AbortSignal;
  onEvent: (event: AgentEvent) => void;
}): RunContext {
  return {
    rfpText: options.rfpText,
    signal: options.signal,
    usage: emptyUsage(),
    emit: (event) => options.onEvent({ ...event, at: Date.now() } as AgentEvent),
  };
}
