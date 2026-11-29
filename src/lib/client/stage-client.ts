import type { StageErrorBody, StageErrorCode, StageRequest } from "@/lib/bid/api";
import type { StageExecutor } from "@/lib/bid/pipeline";
import type { BidEvent } from "@/lib/bid/types";

/** A stage that failed, with a message that is safe to show to the user. */
export class StageError extends Error {
  constructor(
    message: string,
    readonly code: StageErrorCode | "stage_failed" | "network",
  ) {
    super(message);
    this.name = "StageError";
  }
}

/** Parses an NDJSON response body into events as they arrive. */
async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<BidEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) if (line.trim()) yield JSON.parse(line) as BidEvent;
  }
  if (buffer.trim()) yield JSON.parse(buffer) as BidEvent;
}

/** Runs each stage over HTTP, forwarding every streamed event to `onEvent`. */
export function createHttpExecutor(
  onEvent: (event: BidEvent) => void,
  signal: AbortSignal,
): StageExecutor {
  return async (stage, state) => {
    let response: Response;
    try {
      response = await fetch("/api/stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage, state } satisfies StageRequest),
        signal,
      });
    } catch {
      throw new StageError("Couldn't reach the server. Check your connection.", "network");
    }

    if (!response.ok || !response.body) {
      const body = (await response.json().catch(() => null)) as StageErrorBody | null;
      throw new StageError(
        body?.message ?? "The server couldn't start this step.",
        body?.error ?? "stage_failed",
      );
    }

    for await (const event of readEvents(response.body)) {
      onEvent(event);
      if (event.type === "stage_result") return { patch: event.patch, usage: event.usage };
      // Agent-level errors (e.g. research failing) are recoverable; a run-level one is not.
      if (event.type === "error" && !event.agent)
        throw new StageError(event.message, "stage_failed");
    }
    throw new StageError("The connection closed before the step finished.", "stage_failed");
  };
}
