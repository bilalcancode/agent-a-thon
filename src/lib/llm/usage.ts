import "server-only";
import type { Usage } from "@/lib/agents/types";

/**
 * The LiteLLM gateway reports cost and key spend on every response, so the
 * budget guard needs no database: we remember the latest spend we've seen.
 */

/** Stop live runs once key spend reaches this, keeping headroom under the $25 cap. */
const LIVE_SPEND_LIMIT_USD = Number(process.env.LIVE_SPEND_LIMIT_USD ?? 20);

interface BudgetSnapshot {
  spendUsd: number;
  maxBudgetUsd: number | null;
  seenAt: number;
}

let lastBudget: BudgetSnapshot | undefined;

function num(value: string | null): number | null {
  if (value === null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Reads cost and budget headers from a gateway response and records the latest spend. */
export function readUsage(
  headers: Headers,
  tokens: { prompt_tokens?: number; completion_tokens?: number } | undefined,
): Usage {
  const spend = num(headers.get("x-litellm-key-spend"));
  if (spend !== null) {
    lastBudget = {
      spendUsd: spend,
      maxBudgetUsd: num(headers.get("x-litellm-key-max-budget")),
      seenAt: Date.now(),
    };
  }
  return {
    promptTokens: tokens?.prompt_tokens ?? 0,
    completionTokens: tokens?.completion_tokens ?? 0,
    costUsd: num(headers.get("x-litellm-response-cost")) ?? 0,
  };
}

export function addUsage(total: Usage, delta: Usage): void {
  total.promptTokens += delta.promptTokens;
  total.completionTokens += delta.completionTokens;
  total.costUsd += delta.costUsd;
}

export function emptyUsage(): Usage {
  return { promptTokens: 0, completionTokens: 0, costUsd: 0 };
}

/** False once known spend has reached the live-run limit. */
export function isWithinLiveBudget(): boolean {
  return !lastBudget || lastBudget.spendUsd < LIVE_SPEND_LIMIT_USD;
}

export function getBudgetSnapshot(): BudgetSnapshot | undefined {
  return lastBudget;
}
