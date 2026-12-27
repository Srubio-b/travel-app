import type { NextRequest } from "next/server";
import { SITE_URL } from "@/lib/config/site";

function toOrigin(urlString: string | null | undefined): string | null {
  if (!urlString) return null;
  try {
    return new URL(urlString).origin;
  } catch {
    return null;
  }
}

/**
 * Verifies same-origin requests to protect state-changing API endpoints from CSRF.
 * Non-browser requests without Origin/Referer are allowed unless `Sec-Fetch-Site`
 * explicitly reports `cross-site`.
 */
export function verifySameOrigin(request: NextRequest): boolean {
  const allowedOrigins = new Set<string>([request.nextUrl.origin]);
  const siteOrigin = toOrigin(SITE_URL);
  if (siteOrigin) {
    allowedOrigins.add(siteOrigin);
  }

  const originHeader = request.headers.get("origin");
  if (originHeader) {
    const parsedOrigin = toOrigin(originHeader);
    return Boolean(parsedOrigin && allowedOrigins.has(parsedOrigin));
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    const parsedRefererOrigin = toOrigin(refererHeader);
    return Boolean(parsedRefererOrigin && allowedOrigins.has(parsedRefererOrigin));
  }

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite.toLowerCase() === "cross-site") {
    return false;
  }

  return true;
}

/**
 * Reads and parses a JSON request body while enforcing a strict byte-size limit
 * to protect route handlers against oversized payload memory exhaustion.
 */
export async function readJsonBodyWithLimit(
  request: NextRequest,
  maxBytes = 32_768,
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413; error: string }> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return { ok: false, status: 413, error: "Payload too large" };
    }
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return { ok: false, status: 400, error: "Invalid request body" };
  }

  if (Buffer.byteLength(raw, "utf8") > maxBytes) {
    return { ok: false, status: 413, error: "Payload too large" };
  }

  try {
    return { ok: true, data: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON" };
  }
}

/**
 * Strips CR/LF characters to prevent email/HTTP header injection.
 */
export function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}
