import "server-only";

/**
 * Fixed-window, in-memory rate limiter. Per serverless instance rather than global,
 * but enough to stop one visitor from draining the shared LiteLLM budget.
 * The budget guard (key spend from gateway headers) is the hard global limit.
 */
export function createRateLimiter(options: { limit: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return {
    /** Records a hit; returns how long to wait if over the limit. */
    check(key: string): { ok: true } | { ok: false; retryAfterSec: number } {
      const now = Date.now();
      if (hits.size > 5_000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + options.windowMs });
        return { ok: true };
      }
      if (entry.count >= options.limit) {
        return { ok: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
      }
      entry.count++;
      return { ok: true };
    },
  };
}

/** Best-effort client IP from the proxy headers Vercel sets. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}
