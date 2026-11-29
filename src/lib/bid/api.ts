import { z } from "zod";
import { bidStateSchema, STAGES } from "./state";

/** Contract for `POST /api/stage`, shared by the route and the browser client. */
export const stageRequestSchema = z.object({
  stage: z.enum(STAGES),
  state: bidStateSchema,
});

export type StageRequest = z.infer<typeof stageRequestSchema>;

/** Generous upper bound for a request body: RFP text plus all stage outputs. */
export const MAX_REQUEST_BYTES = 400_000;

export type StageErrorCode =
  | "live_unavailable"
  | "budget_exhausted"
  | "rate_limited"
  | "invalid_request"
  | "out_of_order"
  | "too_large";

export interface StageErrorBody {
  error: StageErrorCode;
  message: string;
  retryAfterSec?: number;
}
