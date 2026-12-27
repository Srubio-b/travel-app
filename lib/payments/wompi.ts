import "server-only";
import crypto from "node:crypto";

export const WOMPI_CHECKOUT_URL = "https://checkout.wompi.co/p/";

export interface WompiConfig {
  publicKey: string | null;
  integritySecret: string | null;
  eventsSecret: string | null;
  isCheckoutConfigured: boolean;
  isWebhookConfigured: boolean;
}

export function getWompiConfig(): WompiConfig {
  const publicKey = process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY?.trim() || null;
  const integritySecret = process.env.WOMPI_INTEGRITY_SECRET?.trim() || null;
  const eventsSecret = process.env.WOMPI_EVENTS_SECRET?.trim() || null;

  return {
    publicKey,
    integritySecret,
    eventsSecret,
    isCheckoutConfigured: Boolean(publicKey && integritySecret),
    isWebhookConfigured: Boolean(eventsSecret),
  };
}

/**
 * Computes Wompi Web Checkout integrity SHA-256 hex digest:
 * SHA256(reference + amountInCents + currency + integritySecret)
 */
export function buildWompiIntegritySignature(params: {
  reference: string;
  amountInCents: number;
  currency: "COP";
  integritySecret: string;
}): string {
  const raw = `${params.reference}${params.amountInCents}${params.currency}${params.integritySecret}`;
  return crypto.createHash("sha256").update(raw, "utf8").digest("hex");
}

export interface WompiWebhookPayload {
  event?: string;
  data?: Record<string, unknown>;
  sent_at?: string;
  timestamp?: number | string;
  signature?: {
    properties?: string[];
    checksum?: string;
  };
}

const FORBIDDEN_PATH_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function getNestedValue(obj: Record<string, unknown>, dotPath: string): string {
  const parts = dotPath.split(".");
  let current: unknown = obj;

  for (const part of parts) {
    if (!part || FORBIDDEN_PATH_KEYS.has(part)) {
      return "";
    }
    if (current === null || typeof current !== "object") {
      return "";
    }
    if (!Object.prototype.hasOwnProperty.call(current, part)) {
      return "";
    }
    current = (current as Record<string, unknown>)[part];
  }

  if (current === null || current === undefined) {
    return "";
  }
  return String(current);
}

/**
 * Verifies Wompi event webhook authenticity using properties concatenation + timestamp + eventsSecret.
 */
export function verifyWompiWebhookSignature(
  payload: WompiWebhookPayload,
  headerChecksum: string | null,
  eventsSecret: string,
): boolean {
  const properties = payload.signature?.properties;
  const bodyChecksum = payload.signature?.checksum;
  const timestamp = payload.timestamp;

  if (
    !Array.isArray(properties) ||
    properties.length === 0 ||
    properties.length > 20 ||
    properties.some((prop) => typeof prop !== "string" || prop.length === 0 || prop.length > 100) ||
    !bodyChecksum ||
    !timestamp ||
    !payload.data
  ) {
    return false;
  }

  const candidateChecksum = (headerChecksum ?? bodyChecksum).trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(candidateChecksum)) {
    return false;
  }

  // If both header and body checksum are provided, require both to agree
  if (headerChecksum && headerChecksum.trim().toLowerCase() !== bodyChecksum.trim().toLowerCase()) {
    return false;
  }

  const concatenated = properties.map((prop) => getNestedValue(payload.data!, prop)).join("");
  const expectedDigest = crypto
    .createHash("sha256")
    .update(`${concatenated}${timestamp}${eventsSecret}`, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expectedDigest, "utf8");
  const candidateBuf = Buffer.from(candidateChecksum, "utf8");
  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}
