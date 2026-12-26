import { NextResponse } from "next/server";

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000,
  now = Date.now()
): RateLimitResult {
  const entry = buckets.get(key) ?? { timestamps: [] };
  const cutoff = now - windowMs;
  const active = entry.timestamps.filter((t) => t > cutoff);

  if (active.length >= limit) {
    const oldest = active[0];
    const resetAt = oldest + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    buckets.set(key, { timestamps: active });
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  active.push(now);
  buckets.set(key, { timestamps: active });

  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - active.length),
    resetAt: now + windowMs,
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitBuckets() {
  buckets.clear();
}

export function createRateLimitResponse(result: RateLimitResult) {
  return NextResponse.json(
    {
      error: `Too many requests. Please wait ${result.retryAfterSeconds} seconds before trying again.`,
      code: "RATE_LIMIT_EXCEEDED",
      retryAfterSeconds: result.retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
      },
    }
  );
}
