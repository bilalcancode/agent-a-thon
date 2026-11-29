import { AgentError } from "@/lib/agents/runtime";
import { MAX_REQUEST_BYTES, stageRequestSchema, type StageErrorBody } from "@/lib/bid/api";
import { executeStage } from "@/lib/bid/stages";
import { nextStage } from "@/lib/bid/state";
import type { BidEvent } from "@/lib/bid/types";
import { hasLiveGateway } from "@/lib/env";
import { canStartLiveRun } from "@/lib/llm/budget";
import { clientIp, createRateLimiter } from "@/lib/server/rate-limit";

/** Each stage is one request; the slowest measured stage takes about 160 s. */
export const maxDuration = 300;

/** A full run costs about $0.55, so live runs are scarce: 3 per visitor per hour. */
const runLimiter = createRateLimiter({ limit: 3, windowMs: 60 * 60_000 });
/** A run has at most 6 stages; this also blocks hammering later stages directly. */
const stageLimiter = createRateLimiter({ limit: 24, windowMs: 60 * 60_000 });

function fail(status: number, body: StageErrorBody): Response {
  const headers: HeadersInit = body.retryAfterSec
    ? { "Retry-After": String(body.retryAfterSec) }
    : {};
  return Response.json(body, { status, headers });
}

/**
 * Runs one stage of a bid and streams its events as NDJSON (one JSON event per line).
 * The last line is `stage_result` on success, or `error` if the stage failed.
 */
export async function POST(request: Request) {
  if (!hasLiveGateway()) {
    return fail(503, { error: "live_unavailable", message: "Live agents are not configured." });
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_REQUEST_BYTES) {
    return fail(413, { error: "too_large", message: "The RFP is too large." });
  }

  const parsed = stageRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(400, { error: "invalid_request", message: "The request was not valid." });
  }
  const { stage, state } = parsed.data;

  // The server, not the client, decides what runs next.
  if (nextStage(state) !== stage) {
    return fail(409, { error: "out_of_order", message: `Stage "${stage}" can't run yet.` });
  }

  const ip = clientIp(request);
  const stageCheck = stageLimiter.check(ip);
  if (!stageCheck.ok) {
    return fail(429, { error: "rate_limited", message: "Too many requests.", ...stageCheck });
  }
  if (stage === "analyze") {
    const runCheck = runLimiter.check(ip);
    if (!runCheck.ok) {
      return fail(429, {
        error: "rate_limited",
        message: "You've reached the live-run limit. Try a recorded run, or come back later.",
        retryAfterSec: runCheck.retryAfterSec,
      });
    }
    if (!(await canStartLiveRun())) {
      return fail(503, {
        error: "budget_exhausted",
        message: "The live-run budget is used up. Recorded runs are still available.",
      });
    }
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: BidEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await executeStage(stage, state, { signal: request.signal, onEvent: send });
      } catch (error) {
        console.error(`[stage:${stage}]`, error);
        send({ type: "error", at: Date.now(), message: publicMessage(error) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}

/** Never leak internals (gateway URLs, stack traces) to the browser. */
function publicMessage(error: unknown): string {
  if (error instanceof AgentError) return `The ${error.agent} couldn't finish this step.`;
  if (error instanceof Error && error.name === "AbortError") return "The run was cancelled.";
  return "Something went wrong while the agents were working.";
}
