/**
 * Simple in-memory sliding-window rate limiter.
 *
 * NOTE: This is per-process. On multi-instance deployments (e.g. Vercel with
 * multiple function instances), each instance maintains its own window.
 * For true global rate limiting, replace with a Redis-backed solution
 * (e.g. Upstash + @upstash/ratelimit).
 */

interface RateLimitOptions {
  /** Maximum number of requests allowed within the window */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Unix timestamp (ms) when the oldest request in the window expires */
  resetAt: number;
}

// Module-level Map: persists across requests within the same process
const store = new Map<string, number[]>();

export function rateLimit(
  key: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - options.windowMs;

  // Get existing timestamps, filtering out expired ones
  const timestamps = (store.get(key) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= options.limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: timestamps[0] + options.windowMs,
    };
  }

  timestamps.push(now);
  store.set(key, timestamps);

  // Periodic cleanup: prevent unbounded memory growth
  if (store.size > 10_000) {
    for (const [k, v] of store) {
      if (v.filter((t) => t > windowStart).length === 0) {
        store.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: options.limit - timestamps.length,
    resetAt: timestamps[0] + options.windowMs,
  };
}
