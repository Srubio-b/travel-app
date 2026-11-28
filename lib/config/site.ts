/**
 * Canonical public site URL, used for metadata, robots.txt, and sitemap.xml.
 * Falls back to the production domain when NEXT_PUBLIC_SITE_URL is not set.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://laviajesyaventuras.com";

export const AGENCY_NAME = "L&A Viajes y Aventuras";
export const AGENCY_PHONE_DISPLAY = "+57 318 370 0886";
export const AGENCY_RNT = process.env.NEXT_PUBLIC_AGENCY_RNT ?? "RNT en actualización";
export const AGENCY_EMAIL =
  process.env.NEXT_PUBLIC_AGENCY_EMAIL ?? "contacto@laviajesyaventuras.com";
export const GOOGLE_REVIEWS_URL = process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL ?? "";
export const SOCIAL_URLS = [
  process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "",
  process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "",
].filter(Boolean);

/**
 * Default Colombia WhatsApp contact number (international format, no +).
 */
export const DEFAULT_WHATSAPP_NUMBER = "573183700886";

/**
 * Active WhatsApp number resolved from environment with Colombia fallback.
 */
export const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? DEFAULT_WHATSAPP_NUMBER
).replace(/\D/g, "");

/**
 * Builds a pre-filled wa.me link using the configured agency WhatsApp number.
 */
export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
