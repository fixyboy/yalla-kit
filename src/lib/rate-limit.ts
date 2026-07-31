import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getRedisEnv, hasRedisEnv } from "@/lib/env";

/**
 * Rate limiter for the public POST endpoints, with two backends:
 *
 *  - Upstash Redis (when UPSTASH_REDIS_REST_* are set): a SHARED sliding
 *    window that holds across serverless instances and restarts. This is
 *    what you want in production and on multi-instance / serverless hosts.
 *  - In-memory fixed window (fallback): state lives in this one process,
 *    resets on restart, not shared. Fine for a single Node instance and
 *    for local dev, and it keeps the kit working before Redis is set up.
 *
 * `rateLimit` is async so the same call site works with either backend.
 * If Redis is configured but unreachable, it fails OPEN to the in-memory
 * limiter rather than locking real users out over a transient outage.
 */

// ── In-memory fallback ───────────────────────────────────────────────

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

function pruneExpired(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

function rateLimitInMemory(
  key: string,
  limit: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  if (buckets.size >= MAX_BUCKETS) pruneExpired(now);

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  bucket.count += 1;
  return bucket.count <= limit;
}

// ── Upstash Redis backend ────────────────────────────────────────────

let redis: Redis | null = null;
// One Ratelimit instance per distinct (limit, window); the limiter config
// is baked into the instance, so we cache by config to reuse connections.
const limiters = new Map<string, Ratelimit>();

function getLimiter(limit: number, windowMs: number): Ratelimit {
  const cacheKey = `${limit}:${windowMs}`;
  let limiter = limiters.get(cacheKey);
  if (!limiter) {
    if (!redis) {
      const { url, token } = getRedisEnv();
      redis = new Redis({ url, token });
    }
    const seconds = Math.max(1, Math.ceil(windowMs / 1000));
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, `${seconds} s` as `${number} s`),
      prefix: "yalla-ratelimit",
      analytics: false,
    });
    limiters.set(cacheKey, limiter);
  }
  return limiter;
}

// ── Public API ───────────────────────────────────────────────────────

/**
 * Returns true when the call is allowed, false when the key has exhausted
 * its window. Counts the call either way.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  if (hasRedisEnv()) {
    try {
      const { success } = await getLimiter(limit, windowMs).limit(key);
      return success;
    } catch (error) {
      // Transient Redis failure: don't punish real users, fall back.
      console.error("[rateLimit] Upstash unavailable, using memory:", error);
      return rateLimitInMemory(key, limit, windowMs);
    }
  }
  return rateLimitInMemory(key, limit, windowMs);
}

/**
 * Best-effort client identifier for rate limiting. Behind a proxy/CDN the
 * first x-forwarded-for entry is the client; locally it falls back to a
 * shared key, which is fine (you are the only caller in dev).
 */
export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  return `${scope}:${ip}`;
}
