import type { Decision } from "@/lib/bid/schemas";

/** $1.03M, $265k, $9,800 */
export function usdCompact(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (n >= 10_000) return `$${Math.round(n / 1_000)}k`;
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export function usd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export const DECISION_LABEL: Record<Decision["decision"], string> = {
  bid: "Bid",
  bid_with_conditions: "Bid with conditions",
  no_bid: "No bid",
};

export const DECISION_TONE = {
  bid: "pass",
  bid_with_conditions: "caution",
  no_bid: "danger",
} as const satisfies Record<Decision["decision"], string>;
