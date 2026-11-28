/**
 * Lightweight in-memory sliding-window IP rate limiter per serverless instance.
 */
export function createIpRateLimiter(windowMs: number, maxRequests: number) {
  const hits = new Map<string, number[]>();

  return {
    getClientIp(headers: Headers): string {
      const forwardedFor = headers.get("x-forwarded-for");
      return forwardedFor?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
    },
    isLimited(ip: string): boolean {
      const now = Date.now();
      const recent = (hits.get(ip) ?? []).filter((ts) => now - ts < windowMs);

      if (recent.length >= maxRequests) {
        hits.set(ip, recent);
        return true;
      }

      recent.push(now);
      hits.set(ip, recent);

      if (hits.size > 500) {
        for (const [key, timestamps] of hits) {
          if (timestamps.every((ts) => now - ts >= windowMs)) {
            hits.delete(key);
          }
        }
      }

      return false;
    },
  };
}
