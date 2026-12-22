import Redis from 'ioredis';

/**
 * Redis is OPTIONAL. When REDIS_URL is set we use ioredis (ElastiCache / Upstash /
 * local). When it is not — e.g. the scale-to-zero Amplify deployment, where we run
 * without a managed Redis to keep idle cost at ~₹0 — we fall back to a per-instance
 * in-memory store. The fallback is best-effort: on serverless it is not shared across
 * instances and resets on cold start, which is fine for rate limiting and the
 * ShipRocket token cache. For strict, shared limits in production, set REDIS_URL
 * (Upstash free tier) or swap in a DynamoDB-backed limiter.
 */
const globalForRedis = globalThis as unknown as {
  redis?: Redis | null;
  rlStore?: Map<string, { count: number; resetAt: number }>;
  cacheStore?: Map<string, { val: string; expAt: number }>;
};

/** Shared ioredis client, or null when REDIS_URL is not configured. */
function client(): Redis | null {
  if (globalForRedis.redis !== undefined) return globalForRedis.redis;
  const url = process.env.REDIS_URL;
  globalForRedis.redis = url
    ? new Redis(url, { maxRetriesPerRequest: 3, enableReadyCheck: true, lazyConnect: false })
    : null;
  return globalForRedis.redis;
}

const rlStore = (globalForRedis.rlStore ??= new Map());
const cacheStore = (globalForRedis.cacheStore ??= new Map());

/**
 * Sliding-window rate limiter — N requests per window per key.
 * Uses Redis when available, otherwise an in-memory window (per instance).
 */
export async function rateLimit(opts: {
  key: string;
  limit: number;
  windowSec: number;
}): Promise<{ ok: boolean; remaining: number; resetIn: number }> {
  const { key, limit, windowSec } = opts;
  const redis = client();

  if (redis) {
    const bucket = `rl:${key}`;
    const [count] = await redis
      .multi()
      .incr(bucket)
      .expire(bucket, windowSec, 'NX')
      .exec()
      .then((r) => (r ?? []).map(([, v]) => v as number));
    const ttl = await redis.ttl(bucket);
    return {
      ok: (count ?? 0) <= limit,
      remaining: Math.max(0, limit - (count ?? 0)),
      resetIn: ttl < 0 ? windowSec : ttl,
    };
  }

  const now = Date.now();
  const entry = rlStore.get(key);
  if (!entry || entry.resetAt <= now) {
    rlStore.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { ok: true, remaining: limit - 1, resetIn: windowSec };
  }
  entry.count += 1;
  return {
    ok: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    resetIn: Math.ceil((entry.resetAt - now) / 1000),
  };
}

/** Cache read — Redis when available, else in-memory with TTL. */
export async function cacheGet(key: string): Promise<string | null> {
  const redis = client();
  if (redis) return redis.get(key);
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (entry.expAt <= Date.now()) {
    cacheStore.delete(key);
    return null;
  }
  return entry.val;
}

/** Cache write with a TTL in seconds — Redis when available, else in-memory. */
export async function cacheSet(key: string, val: string, ttlSec: number): Promise<void> {
  const redis = client();
  if (redis) {
    await redis.set(key, val, 'EX', ttlSec);
    return;
  }
  cacheStore.set(key, { val, expAt: Date.now() + ttlSec * 1000 });
}
