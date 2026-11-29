import "server-only";
import { getLlmClient, modelFor } from "./client";
import { getBudgetSnapshot, isWithinLiveBudget, readUsage } from "./usage";

/** How long a spend reading stays trustworthy before it is refreshed. */
const SNAPSHOT_MAX_AGE_MS = 5 * 60_000;

/**
 * Makes sure this instance knows the key's current spend before a live run starts.
 * A cold serverless instance has no reading yet, so it sends the smallest possible
 * request (≈ $0.00002) just to read the spend headers.
 */
export async function canStartLiveRun(): Promise<boolean> {
  const snapshot = getBudgetSnapshot();
  if (!snapshot || Date.now() - snapshot.seenAt > SNAPSHOT_MAX_AGE_MS) {
    try {
      const { data, response } = await getLlmClient()
        .chat.completions.create({
          model: modelFor("fast"),
          max_tokens: 1,
          messages: [{ role: "user", content: "ok" }],
        })
        .withResponse();
      readUsage(response.headers, data.usage);
    } catch {
      return false; // gateway unreachable or budget exhausted: serve replays instead
    }
  }
  return isWithinLiveBudget();
}
