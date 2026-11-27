// Simple in-memory token-bucket rate limiter (per process). Suitable for a
// single-instance local deployment; swap for Redis-backed limiting in production.

interface Bucket {
  tokens: number;
  lastRefill: number;
}

const buckets = new Map<string, Bucket>();

// Opportunistic cleanup so the map does not grow forever.
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (now - bucket.lastRefill > 10 * 60 * 1000) buckets.delete(key);
  }
}, 60 * 1000).unref();

export interface RateLimitOptions {
  limit: number; // max requests
  windowMs: number; // per window
}

/**
 * Returns true when the request should be allowed, false when rate limited.
 */
export function checkRateLimit(key: string, options: RateLimitOptions): boolean {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { tokens: options.limit, lastRefill: now };
    buckets.set(key, bucket);
  }
  const elapsed = now - bucket.lastRefill;
  if (elapsed >= options.windowMs) {
    bucket.tokens = options.limit;
    bucket.lastRefill = now;
  } else {
    const refill = (elapsed / options.windowMs) * options.limit;
    bucket.tokens = Math.min(options.limit, bucket.tokens + refill);
    bucket.lastRefill = now;
  }
  if (bucket.tokens < 1) return false;
  bucket.tokens -= 1;
  return true;
}

export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  return `${scope}:${ip}`;
}
