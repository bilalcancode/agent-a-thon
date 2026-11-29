import "server-only";
import OpenAI from "openai";
import { getEnv } from "@/lib/env";

let client: OpenAI | undefined;

/** OpenAI-compatible client pointed at SSI's LiteLLM gateway (per the SSI guide). */
export function getLlmClient(): OpenAI {
  if (client) return client;
  const env = getEnv();
  client = new OpenAI({
    baseURL: env.LITELLM_BASE_URL,
    apiKey: env.LITELLM_API_KEY,
    timeout: 150_000,
    maxRetries: 1,
  });
  return client;
}

export type ModelTier = "smart" | "fast";

export function modelFor(tier: ModelTier): string {
  const env = getEnv();
  return tier === "smart" ? env.LITELLM_MODEL_SMART : env.LITELLM_MODEL_FAST;
}
