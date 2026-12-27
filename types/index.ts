// Global type definitions — database entity interfaces
// Mirrors the Supabase public schema 1:1

// ── Lookup / Auth ──────────────────────────────────────────

export interface Role {
  id: number; // smallint
  name: string;
  description: string | null;
}

export interface UserRole {
  user_id: string; // uuid
  role_id: number; // smallint
  assigned_at: string; // timestamptz
}

export interface Profile {
  id: string; // uuid – FK → auth.users
  full_name: string;
  email: string; // citext
  phone: string | null;
  avatar_url: string | null;
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
  deleted_at: string | null; // timestamptz – soft delete
}

// ── Destinations ───────────────────────────────────────────

export interface Destination {
  id: string; // uuid – gen_random_uuid()
  name: string;
  slug: string; // UNIQUE
  description: string | null;
  country: string;
  region: string | null;
  image_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

// ── Shared Server Action Result ─────────────────────────────

/**
 * Discriminated union for all Server Action results.
 *
 * The generic `T` is the payload returned on success. Errors always carry
 * a safe, localised string and an optional `field` hint for form-level
 * highlighting.
 */
export type ActionResult<T = void> =
  { success: true; data?: T } | { success: false; error: string; field?: string };

/** Machine-readable error codes for auth UI guidance. */
export type AuthErrorCode =
  "email_exists" | "invalid_credentials" | "email_not_confirmed" | "validation";

/** Structured success payload for auth actions (redirect/confirmation UX). */
export type AuthSuccessData = {
  message?: string;
  redirectTo?: string;
  email?: string;
  requiresEmailConfirmation?: boolean;
};

/** Discriminated union for auth Server Actions with optional UX metadata. */
export type AuthResult =
  | { success: true; data?: AuthSuccessData }
  | { success: false; error: string; field?: string; code?: AuthErrorCode };

// ── Providers ──────────────────────────────────────────────

export interface Provider {
  id: string;
  name: string;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website_url: string | null;
  commission_pct: number | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

// ── Travel Packages ────────────────────────────────────────

export interface PackageItineraryDay {
  day: number;
  title: string;
  description: string;
}

export interface TravelPackage {
  id: string;
  title: string;
  slug: string; // UNIQUE
  description: string;
  price: number; // numeric(10,2)
  duration_days: number;
  what_includes: string | null;
  what_excludes: string | null;
  is_national: boolean;
  includes_flights?: boolean;
  tags?: string[];
  is_active: boolean;
  published_at: string | null; // timestamptz
  meta_title?: string | null;
  meta_description?: string | null;
  video_url?: string | null;
  provider_id?: string | null;
  departure_city?: string | null;
  season_label?: string | null;
  valid_from?: string | null;
  valid_until?: string | null;
  min_travelers?: number;
  itinerary?: PackageItineraryDay[];
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

// ── M:N Junction ───────────────────────────────────────────

export interface PackageDestination {
  package_id: string; // uuid
  destination_id: string; // uuid
  display_order: number; // smallint
}

export interface PackageImage {
  id: string;
  package_id: string;
  url: string;
  alt_text: string | null;
  is_primary: boolean;
  display_order: number;
  created_at: string;
}

// ── Client History ─────────────────────────────────────────

export interface ClientTrip {
  id: string;
  client_id: string; // FK → profiles.id
  package_id: string; // FK → travel_packages.id (RESTRICT)
  booking_date: string; // date
  trip_start: string; // date
  trip_end: string | null; // date
  status: "upcoming" | "confirmed" | "completed" | "cancelled";
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

// ── Travel Guides (SEO Blog) ───────────────────────────────

export interface TravelGuide {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image_url: string | null;
  destination_id: string | null;
  reading_time_min: number;
  meta_title: string | null;
  meta_description: string | null;
  is_active: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

// ── Analytics ──────────────────────────────────────────────

export interface WhatsAppEvent {
  id: string;
  event_type: string;
  source: string;
  locale: string;
  package_id: string | null;
  package_slug: string | null;
  destination_slug: string | null;
  page_path: string | null;
  created_at: string;
}

// ── Referral Codes ─────────────────────────────────────────

export interface ReferralCode {
  id: string;
  client_id: string;
  code: string; // UNIQUE (varchar 20)
  created_at: string;
  used_count: number;
  max_uses: number | null; // NULL = unlimited
  is_active: boolean;
  deleted_at: string | null;
}

// ── Sprint 4: Hybrid Bookings, Fixed Departures & Payments ─

export type DepartureStatus = "open" | "sold_out" | "cancelled";

export interface PackageDeparture {
  id: string;
  package_id: string;
  departure_date: string;
  return_date: string | null;
  total_seats: number;
  booked_seats: number;
  price_override_cop: number | null;
  status: DepartureStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type BookingStatus =
  "pending_deposit" | "deposit_paid" | "paid_in_full" | "cancelled" | "refunded";

export interface Booking {
  id: string;
  booking_code: string;
  package_id: string;
  departure_id: string | null;
  user_id: string | null;
  client_name: string;
  client_email: string;
  client_phone: string;
  client_document: string | null;
  travelers_count: number;
  travel_date: string | null;
  total_cop: number;
  deposit_cop: number;
  amount_paid_cop: number;
  status: BookingStatus;
  internal_notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export type PaymentProvider = "wompi" | "manual_transfer" | "manual_cash";
export type PaymentKind = "deposit" | "balance" | "full";
export type PaymentStatus = "pending" | "approved" | "declined" | "voided" | "error";

export interface Payment {
  id: string;
  booking_id: string;
  provider: PaymentProvider;
  provider_reference: string;
  provider_transaction_id: string | null;
  kind: PaymentKind;
  amount_cop: number;
  currency: string;
  status: PaymentStatus;
  raw_webhook_payload: Record<string, unknown> | null;
  paid_at: string | null;
  created_at: string;
}
