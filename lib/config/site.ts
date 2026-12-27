/**
 * Canonical public site URL, used for metadata, robots.txt, and sitemap.xml.
 * Falls back to the production domain when NEXT_PUBLIC_SITE_URL is not set.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://laviajesyaventuras.com";

export const AGENCY_NAME = "L&A Viajes y Aventuras";
export const AGENCY_PHONE_DISPLAY = "+57 318 370 0886";
export const AGENCY_RNT = process.env.NEXT_PUBLIC_AGENCY_RNT ?? "RNT 156009";
export const AGENCY_LOCATION_LABEL = "Bello, Antioquia, Colombia";
export const AGENCY_EMAIL = process.env.NEXT_PUBLIC_AGENCY_EMAIL ?? "laviajesyaventuras@gmail.com";
export const GOOGLE_MAPS_EMBED_URL =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL ??
  "https://www.google.com/maps?q=L%26A+Viajes+y+Aventuras+Bello+Antioquia&ll=6.3292879,-75.5636055&z=16&output=embed";
export const GOOGLE_REVIEWS_URL =
  process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL ??
  "https://www.google.com/maps/place/L%26A+Viajes+y+Aventuras/@6.3292932,-75.5661804,17z/data=!4m8!3m7!1s0x8e442f886d282617:0x9a77c2678cc92421!8m2!3d6.3292879!4d-75.5636055!9m1!1b1!16s%2Fg%2F11f8htpyy9";
export const INSTAGRAM_URL =
  process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "https://www.instagram.com/laviajesyaventuras/";
export const FACEBOOK_URL =
  process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "https://www.facebook.com/laaventuras/";
export const TIKTOK_URL =
  process.env.NEXT_PUBLIC_TIKTOK_URL ?? "https://www.tiktok.com/@laviajesyaventuras";
export const SOCIAL_URLS = [INSTAGRAM_URL, FACEBOOK_URL, TIKTOK_URL].filter(Boolean);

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
