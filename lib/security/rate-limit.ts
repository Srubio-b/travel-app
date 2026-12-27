const MAX_KEYS = 2000;
const IP_PATTERN = /^[a-fA-F0-9:.]+$/;

function sanitizeIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const candidate = raw.split(",")[0]?.trim() ?? "";
  if (!candidate || candidate.length > 64 || !IP_PATTERN.test(candidate)) {
    return null;
  }
  return candidate;
}

/**
 * Lightweight in-memory sliding-window IP/key rate limiter per serverless instance.
 * Enforces a hard key cap to prevent unbounded memory growth under distributed floods.
 */
export function createIpRateLimiter(windowMs: number, maxRequests: number) {
  const hits = new Map<string, number[]>();

  function prune(now: number) {
    for (const [key, timestamps] of hits) {
      if (timestamps.every((ts) => now - ts >= windowMs)) {
        hits.delete(key);
      }
    }
    if (hits.size > MAX_KEYS) {
      const overflow = hits.size - MAX_KEYS;
      let removed = 0;
      for (const key of hits.keys()) {
        hits.delete(key);
        removed++;
        if (removed >= overflow) break;
      }
    }
  }

  return {
    getClientIp(headers: Headers): string {
      return (
        sanitizeIp(headers.get("x-vercel-forwarded-for")) ??
        sanitizeIp(headers.get("cf-connecting-ip")) ??
        sanitizeIp(headers.get("x-real-ip")) ??
        sanitizeIp(headers.get("x-forwarded-for")) ??
        "unknown"
      );
    },
    check(key: string): { limited: boolean; retryAfterSec: number } {
      const now = Date.now();
      const recent = (hits.get(key) ?? []).filter((ts) => now - ts < windowMs);

      if (recent.length >= maxRequests) {
        hits.set(key, recent);
        const oldest = recent[0] ?? now;
        const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
        return { limited: true, retryAfterSec };
      }

      recent.push(now);
      hits.set(key, recent);

      if (hits.size > 500) {
        prune(now);
      }

      return { limited: false, retryAfterSec: 0 };
    },
    isLimited(key: string): boolean {
      return this.check(key).limited;
    },
  };
}
