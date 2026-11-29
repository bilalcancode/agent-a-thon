import "server-only";
import { z } from "zod";

/**
 * Server-only environment. Never import this from client components:
 * the `server-only` import makes that a build error, so the LiteLLM key
 * can't end up in the browser bundle.
 */
const envSchema = z.object({
  LITELLM_BASE_URL: z.url(),
  LITELLM_API_KEY: z.string().min(1),
  /** Strong model for reasoning, architecture, red-teaming and writing. */
  LITELLM_MODEL_SMART: z.string().min(1).default("claude-sonnet-5-5"),
  /** Fast, cheap model for extraction, research and formatting. */
  LITELLM_MODEL_FAST: z.string().min(1).default("claude-haiku"),
});

export type ServerEnv = z.infer<typeof envSchema>;

let cached: ServerEnv | undefined;

export function getEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid server environment: ${missing}`);
  }
  cached = parsed.data;
  return cached;
}

/** True when the LiteLLM gateway is configured (used to choose live vs. replay mode). */
export function hasLiveGateway(): boolean {
  return Boolean(process.env.LITELLM_BASE_URL && process.env.LITELLM_API_KEY);
}
