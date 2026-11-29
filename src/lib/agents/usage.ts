import type { Usage } from "./types";

/** Pure usage arithmetic, safe to use on the server and in the browser. */

export function emptyUsage(): Usage {
  return { promptTokens: 0, completionTokens: 0, costUsd: 0 };
}

export function addUsage(total: Usage, delta: Usage): void {
  total.promptTokens += delta.promptTokens;
  total.completionTokens += delta.completionTokens;
  total.costUsd += delta.costUsd;
}
