/**
 * Minimal in-memory fixed-window rate limiter for the public POST endpoints.
 *
 * Scope and honesty: state lives in this server process, which fits the
 * kit's deployment profile (a single Node instance on Hostinger or one
 * serverless region). It resets on restart and is NOT shared across
 * instances; if you scale to several instances or want spam protection
 * beyond throttling, move to a shared store (e.g. Upstash Redis) or add
 * Cloudflare Turnstile on the forms.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

function pruneExpired(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Returns true when the call is allowed, false when the key has exhausted
 * its window. Counts the call either way.
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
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
