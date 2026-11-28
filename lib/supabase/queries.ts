import "server-only";

import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { PackageItineraryDay } from "@/types";
import { SupabaseQueryError, classifySupabaseError, mapSupabaseError } from "@/lib/supabase/errors";
import { logQueryError } from "@/lib/logger";

export { SupabaseQueryError };
export type { PackageItineraryDay };

function parseItinerary(raw: unknown): PackageItineraryDay[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is PackageItineraryDay =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as PackageItineraryDay).day === "number" &&
        typeof (item as PackageItineraryDay).title === "string" &&
        typeof (item as PackageItineraryDay).description === "string",
    )
    .sort((a, b) => a.day - b.day);
}

function resolveStorageMediaUrl(supabase: SupabaseClient<Database>, pathOrUrl: string): string {
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  return supabase.storage.from("package-images").getPublicUrl(pathOrUrl).data.publicUrl;
}

export type PackageDestinationSummary = {
  slug: string;
  name: string;
  country: string;
};

export type PackageCardData = {
  id: string;
  title: string;
  slug: string;
  price: number;
  durationDays: number;
  isNational: boolean;
  includesFlights: boolean;
  tags: string[];
  primaryImage: { url: string; altText: string | null } | null;
  destinations: PackageDestinationSummary[];
};

export type ListPackagesOptions = {
  tipo?: "nacional" | "internacional";
  limit?: number;
};

type ListPackagesRow = {
  id: string;
  title: string;
  slug: string;
  price: number;
  duration_days: number;
  is_national: boolean;
  includes_flights?: boolean | null;
  tags?: string[] | null;
  package_images: {
    url: string;
    alt_text: string | null;
    is_primary: boolean;
  }[];
  package_destinations: {
    destinations: {
      slug: string;
      name: string;
      country: string;
    } | null;
  }[];
};

function assertListPackagesRow(value: unknown): asserts value is ListPackagesRow {
  if (!value || typeof value !== "object") {
    throw new SupabaseQueryError("Invalid package row shape returned from Supabase", "unknown");
  }
}

export const listPackages = cache(async function listPackages(
  supabase: SupabaseClient<Database>,
  options?: ListPackagesOptions,
): Promise<PackageCardData[]> {
  let query = supabase
    .from("travel_packages")
    .select(
      `
      *,
      package_images (url, alt_text, is_primary),
      package_destinations (
        destinations ( slug, name, country )
      )
    `,
    )
    .eq("is_active", true)
    .not("published_at", "is", null)
    .lte("published_at", new Date().toISOString())
    .is("deleted_at", null);

  if (options?.tipo === "nacional") {
    query = query.eq("is_national", true);
  } else if (options?.tipo === "internacional") {
    query = query.eq("is_national", false);
  }

  query = query.order("created_at", { ascending: false });

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query.returns<ListPackagesRow[]>();

  if (error) {
    logQueryError("listPackages", error);
    throw new SupabaseQueryError(
      mapSupabaseError(error, "es"),
      classifySupabaseError(error),
      error,
    );
  }

  const rows = data ?? [];
  rows.forEach(assertListPackagesRow);

  return rows.map((row) => {
    const images = row.package_images ?? [];
    const primary = images.find((img) => img.is_primary) ?? images[0] ?? null;
    const primaryImage = primary
      ? {
          url: resolveStorageMediaUrl(supabase, primary.url),
          altText: primary.alt_text,
        }
      : null;

    const destinations = (row.package_destinations ?? [])
      .map((pd) => pd.destinations)
      .filter((d): d is PackageDestinationSummary => d !== null);

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      price: row.price,
      durationDays: row.duration_days,
      isNational: row.is_national,
      includesFlights: Boolean(row.includes_flights),
      tags: Array.isArray(row.tags) ? row.tags : [],
      primaryImage,
      destinations,
    };
  });
});

export type PackageImage = {
  url: string;
  altText: string | null;
  isPrimary: boolean;
};

export type PackageDetailData = {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  durationDays: number;
  isNational: boolean;
  includesFlights: boolean;
  tags: string[];
  whatIncludes: string | null;
  whatExcludes: string | null;
  videoUrl: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  departureCity: string | null;
  seasonLabel: string | null;
  validFrom: string | null;
  validUntil: string | null;
  minTravelers: number;
  itinerary: PackageItineraryDay[];
  images: PackageImage[];
  destinations: PackageDestinationSummary[];
  departures: {
    id: string;
    departureDate: string;
    returnDate: string | null;
    totalSeats: number;
    bookedSeats: number;
    priceOverrideCop: number | null;
    status: string;
    notes: string | null;
  }[];
};

type PackageDetailRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  duration_days: number;
  is_national: boolean;
  includes_flights?: boolean | null;
  tags?: string[] | null;
  what_includes: string | null;
  what_excludes: string | null;
  video_url?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  departure_city?: string | null;
  season_label?: string | null;
  valid_from?: string | null;
  valid_until?: string | null;
  min_travelers?: number | null;
  itinerary?: unknown;
  package_images: {
    url: string;
    alt_text: string | null;
    is_primary: boolean;
    display_order: number;
  }[];
  package_destinations: {
    destinations: {
      slug: string;
      name: string;
      country: string;
      is_active: boolean;
      deleted_at: string | null;
    } | null;
  }[];
};

export const getPackageBySlug = cache(async function getPackageBySlug(
  supabase: SupabaseClient<Database>,
  slug: string,
): Promise<PackageDetailData | null> {
  const { data, error } = await supabase
    .from("travel_packages")
    .select(
      `
      *,
      package_images (url, alt_text, is_primary, display_order),
      package_destinations (
        destinations ( slug, name, country, is_active, deleted_at )
      )
    `,
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .not("published_at", "is", null)
    .lte("published_at", new Date().toISOString())
    .is("deleted_at", null)
    .maybeSingle()
    .returns<PackageDetailRow>();

  if (error) {
    logQueryError("getPackageBySlug", error);
    throw new SupabaseQueryError(
      mapSupabaseError(error, "es"),
      classifySupabaseError(error),
      error,
    );
  }

  if (!data) return null;

  const images = (data.package_images ?? [])
    .slice()
    .sort((a, b) => a.display_order - b.display_order)
    .map((img) => ({
      url: resolveStorageMediaUrl(supabase, img.url),
      altText: img.alt_text,
      isPrimary: img.is_primary,
    }));

  const destinations = (data.package_destinations ?? [])
    .map((pd) => pd.destinations)
    .filter((d): d is NonNullable<typeof d> => d !== null)
    .filter((d) => d.is_active && d.deleted_at === null)
    .map(({ slug, name, country }) => ({ slug, name, country }));

  const todayIso = new Date().toISOString().slice(0, 10);
  const { data: departureRows, error: departureError } = await supabase
    .from("package_departures")
    .select(
      "id, departure_date, return_date, total_seats, booked_seats, price_override_cop, status, notes",
    )
    .eq("package_id", data.id)
    .in("status", ["open", "sold_out"])
    .gte("departure_date", todayIso)
    .order("departure_date", { ascending: true });

  const departuresMissing = departureError?.code === "42P01" || departureError?.code === "PGRST205";

  const departures = departuresMissing
    ? []
    : (departureRows ?? []).map((dep) => ({
        id: dep.id,
        departureDate: dep.departure_date,
        returnDate: dep.return_date,
        totalSeats: dep.total_seats,
        bookedSeats: dep.booked_seats,
        priceOverrideCop: dep.price_override_cop,
        status: dep.status,
        notes: dep.notes,
      }));

  return {
    id: data.id,
    title: data.title,
    slug: data.slug,
    description: data.description,
    price: data.price,
    durationDays: data.duration_days,
    isNational: data.is_national,
    includesFlights: Boolean(data.includes_flights),
    tags: Array.isArray(data.tags) ? data.tags : [],
    whatIncludes: data.what_includes,
    whatExcludes: data.what_excludes,
    videoUrl: data.video_url ? resolveStorageMediaUrl(supabase, data.video_url) : null,
    metaTitle: data.meta_title ?? null,
    metaDescription: data.meta_description ?? null,
    departureCity: data.departure_city ?? null,
    seasonLabel: data.season_label ?? null,
    validFrom: data.valid_from ?? null,
    validUntil: data.valid_until ?? null,
    minTravelers: data.min_travelers ?? 1,
    itinerary: parseItinerary(data.itinerary),
    images,
    destinations,
    departures,
  };
});

export type DestinationPackageSummary = {
  slug: string;
  title: string;
  price: number;
  durationDays: number;
  isNational: boolean;
  includesFlights: boolean;
  tags: string[];
  primaryImage: { url: string; altText: string | null } | null;
};

export type DestinationDetailData = {
  id: string;
  slug: string;
  name: string;
  country: string;
  region: string | null;
  isNational: boolean;
  description: string | null;
  imageUrl: string | null;
  heroImageUrl: string | null;
  videoUrl: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  galleryImages: PackageImage[];
  packages: DestinationPackageSummary[];
};

type DestinationDetailRow = {
  id: string;
  slug: string;
  name: string;
  country: string;
  region: string | null;
  description: string | null;
  image_url: string | null;
  hero_image_url?: string | null;
  video_url?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  package_destinations: {
    travel_packages: {
      slug: string;
      title: string;
      price: number;
      duration_days: number;
      is_national: boolean;
      includes_flights?: boolean | null;
      tags?: string[] | null;
      is_active: boolean;
      published_at: string | null;
      deleted_at: string | null;
      package_images: {
        url: string;
        alt_text: string | null;
        is_primary: boolean;
      }[];
    } | null;
  }[];
};

export const getDestinationBySlug = cache(async function getDestinationBySlug(
  supabase: SupabaseClient<Database>,
  slug: string,
): Promise<DestinationDetailData | null> {
  const { data, error } = await supabase
    .from("destinations")
    .select(
      `
      *,
      package_destinations (
        travel_packages (
          slug, title, price, duration_days, is_national,
          includes_flights, tags,
          is_active, published_at, deleted_at,
          package_images (url, alt_text, is_primary)
        )
      )
    `,
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .is("deleted_at", null)
    .maybeSingle()
    .returns<DestinationDetailRow>();

  if (error) {
    logQueryError("getDestinationBySlug", error);
    throw new SupabaseQueryError(
      mapSupabaseError(error, "es"),
      classifySupabaseError(error),
      error,
    );
  }

  if (!data) return null;

  const now = new Date().toISOString();
  const activePackages = (data.package_destinations ?? [])
    .map((pd) => pd.travel_packages)
    .filter(
      (tp): tp is NonNullable<typeof tp> =>
        tp !== null &&
        tp.is_active &&
        tp.published_at !== null &&
        tp.published_at <= now &&
        tp.deleted_at === null,
    );

  const packages = activePackages.map((tp) => {
    const images = tp.package_images ?? [];
    const primary = images.find((img) => img.is_primary) ?? images[0] ?? null;
    const primaryImage = primary
      ? {
          url: resolveStorageMediaUrl(supabase, primary.url),
          altText: primary.alt_text,
        }
      : null;

    return {
      slug: tp.slug,
      title: tp.title,
      price: tp.price,
      durationDays: tp.duration_days,
      isNational: tp.is_national,
      includesFlights: Boolean(tp.includes_flights),
      tags: Array.isArray(tp.tags) ? tp.tags : [],
      primaryImage,
    };
  });

  const resolvedImageUrl = data.image_url ? resolveStorageMediaUrl(supabase, data.image_url) : null;
  const resolvedHeroImageUrl = data.hero_image_url
    ? resolveStorageMediaUrl(supabase, data.hero_image_url)
    : null;

  const galleryMap = new Map<string, PackageImage>();
  if (resolvedHeroImageUrl) {
    galleryMap.set(resolvedHeroImageUrl, {
      url: resolvedHeroImageUrl,
      altText: `${data.name}, ${data.country}`,
      isPrimary: true,
    });
  }
  if (resolvedImageUrl && !galleryMap.has(resolvedImageUrl)) {
    galleryMap.set(resolvedImageUrl, {
      url: resolvedImageUrl,
      altText: data.name,
      isPrimary: galleryMap.size === 0,
    });
  }
  for (const tp of activePackages) {
    for (const img of tp.package_images ?? []) {
      const resolved = resolveStorageMediaUrl(supabase, img.url);
      if (!galleryMap.has(resolved) && galleryMap.size < 12) {
        galleryMap.set(resolved, {
          url: resolved,
          altText: img.alt_text ?? data.name,
          isPrimary: false,
        });
      }
    }
  }

  return {
    id: data.id,
    slug: data.slug,
    name: data.name,
    country: data.country,
    region: data.region,
    isNational: data.country.trim().toLowerCase() === "colombia",
    description: data.description,
    imageUrl: resolvedImageUrl,
    heroImageUrl: resolvedHeroImageUrl,
    videoUrl: data.video_url ? resolveStorageMediaUrl(supabase, data.video_url) : null,
    metaTitle: data.meta_title ?? null,
    metaDescription: data.meta_description ?? null,
    galleryImages: Array.from(galleryMap.values()),
    packages,
  };
});

export type ActiveSlugs = {
  packages: { slug: string; updatedAt: string }[];
  destinations: { slug: string; updatedAt: string }[];
  guides: { slug: string; updatedAt: string }[];
};

export const getAllActiveSlugs = cache(async function getAllActiveSlugs(
  supabase: SupabaseClient<Database>,
): Promise<ActiveSlugs> {
  const nowIso = new Date().toISOString();
  const [packagesResult, destinationsResult, guidesResult] = await Promise.all([
    supabase
      .from("travel_packages")
      .select("slug, updated_at")
      .eq("is_active", true)
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .is("deleted_at", null)
      .returns<{ slug: string; updated_at: string }[]>(),
    supabase
      .from("destinations")
      .select("slug, updated_at")
      .eq("is_active", true)
      .is("deleted_at", null)
      .returns<{ slug: string; updated_at: string }[]>(),
    supabase
      .from("travel_guides")
      .select("slug, updated_at")
      .eq("is_active", true)
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .is("deleted_at", null)
      .returns<{ slug: string; updated_at: string }[]>(),
  ]);

  if (packagesResult.error) {
    logQueryError("getAllActiveSlugs:packages", packagesResult.error);
    throw new SupabaseQueryError(
      mapSupabaseError(packagesResult.error, "es"),
      classifySupabaseError(packagesResult.error),
      packagesResult.error,
    );
  }

  if (destinationsResult.error) {
    logQueryError("getAllActiveSlugs:destinations", destinationsResult.error);
    throw new SupabaseQueryError(
      mapSupabaseError(destinationsResult.error, "es"),
      classifySupabaseError(destinationsResult.error),
      destinationsResult.error,
    );
  }

  const guidesMissing =
    guidesResult.error?.code === "42P01" || guidesResult.error?.code === "PGRST205";
  if (guidesResult.error && !guidesMissing) {
    logQueryError("getAllActiveSlugs:guides", guidesResult.error);
  }

  return {
    packages: (packagesResult.data ?? []).map((row) => ({
      slug: row.slug,
      updatedAt: row.updated_at,
    })),
    destinations: (destinationsResult.data ?? []).map((row) => ({
      slug: row.slug,
      updatedAt: row.updated_at,
    })),
    guides: (guidesResult.error ? [] : (guidesResult.data ?? [])).map((row) => ({
      slug: row.slug,
      updatedAt: row.updated_at,
    })),
  };
});

export type GuideCardData = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string | null;
  readingTimeMin: number;
  publishedAt: string | null;
  destination: { slug: string; name: string; country: string } | null;
};

export type GuideDetailData = GuideCardData & {
  content: string;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt: string;
};

type RawPublicGuideRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_image_url: string | null;
  reading_time_min: number;
  meta_title: string | null;
  meta_description: string | null;
  published_at: string | null;
  updated_at: string;
  destinations: { slug: string; name: string; country: string } | null;
};

export const listGuides = cache(async function listGuides(
  supabase: SupabaseClient<Database>,
  options?: { limit?: number },
): Promise<GuideCardData[]> {
  let query = supabase
    .from("travel_guides")
    .select(
      `
      id, slug, title, excerpt, cover_image_url, reading_time_min, published_at,
      destinations ( slug, name, country )
    `,
    )
    .eq("is_active", true)
    .not("published_at", "is", null)
    .lte("published_at", new Date().toISOString())
    .is("deleted_at", null)
    .order("published_at", { ascending: false });

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query.returns<Omit<RawPublicGuideRow, "content">[]>();

  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return [];
    logQueryError("listGuides", error);
    return [];
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    coverImageUrl: row.cover_image_url
      ? resolveStorageMediaUrl(supabase, row.cover_image_url)
      : null,
    readingTimeMin: row.reading_time_min,
    publishedAt: row.published_at,
    destination: row.destinations,
  }));
});

export const getGuideBySlug = cache(async function getGuideBySlug(
  supabase: SupabaseClient<Database>,
  slug: string,
): Promise<GuideDetailData | null> {
  const { data, error } = await supabase
    .from("travel_guides")
    .select(
      `
      id, slug, title, excerpt, content, cover_image_url, reading_time_min,
      meta_title, meta_description, published_at, updated_at,
      destinations ( slug, name, country )
    `,
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .not("published_at", "is", null)
    .lte("published_at", new Date().toISOString())
    .is("deleted_at", null)
    .maybeSingle()
    .returns<RawPublicGuideRow>();

  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return null;
    logQueryError("getGuideBySlug", error);
    return null;
  }

  if (!data) return null;

  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    excerpt: data.excerpt,
    content: data.content,
    coverImageUrl: data.cover_image_url
      ? resolveStorageMediaUrl(supabase, data.cover_image_url)
      : null,
    readingTimeMin: data.reading_time_min,
    metaTitle: data.meta_title,
    metaDescription: data.meta_description,
    publishedAt: data.published_at,
    updatedAt: data.updated_at,
    destination: data.destinations,
  };
});

export type DestinationCardData = {
  slug: string;
  name: string;
  country: string;
  region: string | null;
  isNational: boolean;
  description: string | null;
  imageUrl: string | null;
  packageCount: number;
};

type ListDestinationsRow = {
  slug: string;
  name: string;
  country: string;
  region: string | null;
  description: string | null;
  image_url: string | null;
  package_destinations: {
    travel_packages: {
      is_active: boolean;
      published_at: string | null;
      deleted_at: string | null;
    } | null;
  }[];
};

export const listDestinations = cache(async function listDestinations(
  supabase: SupabaseClient<Database>,
): Promise<DestinationCardData[]> {
  const { data, error } = await supabase
    .from("destinations")
    .select(
      `
      slug, name, country, region, description, image_url,
      package_destinations (
        travel_packages ( is_active, published_at, deleted_at )
      )
    `,
    )
    .eq("is_active", true)
    .is("deleted_at", null)
    .order("name", { ascending: true })
    .returns<ListDestinationsRow[]>();

  if (error) {
    logQueryError("listDestinations", error);
    throw new SupabaseQueryError(
      mapSupabaseError(error, "es"),
      classifySupabaseError(error),
      error,
    );
  }

  const rows = data ?? [];
  const now = new Date().toISOString();

  return rows.map((row) => {
    const packageCount = (row.package_destinations ?? []).filter((pd) => {
      const tp = pd.travel_packages;
      return (
        tp !== null &&
        tp.is_active &&
        tp.published_at !== null &&
        tp.published_at <= now &&
        tp.deleted_at === null
      );
    }).length;

    return {
      slug: row.slug,
      name: row.name,
      country: row.country,
      region: row.region,
      isNational: row.country.trim().toLowerCase() === "colombia",
      description: row.description,
      imageUrl: row.image_url ? resolveStorageMediaUrl(supabase, row.image_url) : null,
      packageCount,
    };
  });
});
