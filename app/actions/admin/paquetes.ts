"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { slugify } from "@/lib/utils/slug";
import {
  deleteImage,
  getPublicUrl,
  moveImage,
  uploadImage,
  validateImageMagicBytes,
} from "@/lib/supabase/storage";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { logQueryError } from "@/lib/logger";
import { routing } from "@/lib/i18n/routing";
import { paqueteSchema } from "@/lib/validation/schemas";
import { withAdminAction } from "./_shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { ActionResult } from "@/types";

function getPathExtension(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase();
  return ext && ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "webp";
}

function parseGalleryItems(formData: FormData): { url: string; altText?: string | null }[] {
  const rawItems = formData.get("image_items") as string | null;
  if (rawItems) {
    return JSON.parse(rawItems);
  }
  const rawUrls = formData.get("image_urls") as string | null;
  if (rawUrls) {
    const urls = JSON.parse(rawUrls) as string[];
    return urls.map((url) => ({ url, altText: null }));
  }
  return [];
}

function parseItineraryItems(formData: FormData): unknown {
  const raw = formData.get("itinerary") as string | null;
  if (!raw) return [];
  return JSON.parse(raw);
}

function revalidatePaquetePaths(slug?: string) {
  for (const loc of routing.locales) {
    revalidatePath(`/${loc}/admin/paquetes`);
    revalidatePath(`/${loc}`);
    revalidatePath(`/${loc}/paquetes`);
    revalidatePath(`/${loc}/destinos`);
    if (slug) {
      revalidatePath(`/${loc}/paquetes/${slug}`);
    }
  }
  revalidatePath("/sitemap.xml");
}

/* ──────────────────────────────────────────────
 * Create
 * ────────────────────────────────────────────── */

export const createPaquete = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    let rawDestinationIds: unknown;
    let rawImages: unknown;
    let rawItinerary: unknown;
    let rawTags: unknown;

    try {
      rawDestinationIds = JSON.parse((formData.get("destination_ids") as string) || "[]");
      rawImages = parseGalleryItems(formData);
      rawItinerary = parseItineraryItems(formData);
      rawTags = JSON.parse((formData.get("tags") as string) || "[]");
    } catch {
      return {
        success: false,
        error: "Error al procesar los datos del formulario.",
      };
    }

    const rawMinTravelers = parseInt((formData.get("min_travelers") as string) || "1", 10);

    const parsed = paqueteSchema.safeParse({
      title: formData.get("title"),
      slug: formData.get("slug") || undefined,
      description: formData.get("description"),
      includes: formData.get("includes"),
      excludes: formData.get("excludes"),
      duration_days: parseInt(formData.get("duration_days") as string, 10),
      is_national: formData.get("is_national") === "on",
      includes_flights: formData.get("includes_flights") === "on",
      tags: rawTags,
      price_cop: parseFloat(formData.get("price_cop") as string),
      is_active: formData.get("is_active") === "on",
      publish_now: formData.get("publish_now") === "on",
      meta_title: formData.get("meta_title"),
      meta_description: formData.get("meta_description"),
      video_url: formData.get("video_url") ?? "",
      provider_id: formData.get("provider_id") ?? "",
      departure_city: formData.get("departure_city") ?? "",
      season_label: formData.get("season_label") ?? "",
      valid_from: formData.get("valid_from") ?? "",
      valid_until: formData.get("valid_until") ?? "",
      min_travelers: Number.isNaN(rawMinTravelers) ? 1 : rawMinTravelers,
      itinerary: rawItinerary,
      destination_ids: rawDestinationIds,
      images: rawImages,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return {
        success: false,
        error: issue?.message ?? "Datos inválidos.",
        field: issue?.path[0]?.toString(),
      };
    }

    const input = parsed.data;
    const slug =
      (input.slug && input.slug.length > 0 ? input.slug : slugify(input.title)) ||
      slugify(input.title);

    const { data: existing } = await adminClient
      .from("travel_packages")
      .select("id")
      .eq("slug", slug)
      .is("deleted_at", null)
      .maybeSingle();

    if (existing) {
      return { success: false, error: "Ya existe un paquete con ese slug.", field: "slug" };
    }

    const { data: pkg, error } = await adminClient
      .from("travel_packages")
      .insert({
        title: input.title,
        slug,
        description: input.description,
        what_includes: input.includes,
        what_excludes: input.excludes,
        duration_days: input.duration_days,
        is_national: input.is_national,
        includes_flights: input.includes_flights,
        tags: input.tags,
        price: input.price_cop,
        is_active: input.is_active,
        published_at: input.publish_now ? new Date().toISOString() : null,
        meta_title: input.meta_title,
        meta_description: input.meta_description,
        video_url: input.video_url,
        provider_id: input.provider_id,
        departure_city: input.departure_city,
        season_label: input.season_label,
        valid_from: input.valid_from,
        valid_until: input.valid_until,
        min_travelers: input.min_travelers,
        itinerary: input.itinerary.map((d, idx) => ({ ...d, day: idx + 1 })),
      })
      .select("id")
      .single();

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    const { error: pdError } = await adminClient.from("package_destinations").insert(
      input.destination_ids.map((destId, i) => ({
        package_id: pkg.id,
        destination_id: destId,
        display_order: i,
      })),
    );

    if (pdError) {
      await adminClient.from("travel_packages").delete().eq("id", pkg.id);
      return { success: false, error: mapSupabaseError(pdError, locale) };
    }

    if (input.images.length > 0) {
      const imageRows: {
        package_id: string;
        url: string;
        is_primary: boolean;
        display_order: number;
        alt_text: string | null;
      }[] = [];

      for (let i = 0; i < input.images.length; i++) {
        const item = input.images[i];
        let finalPath = item.url;

        if (item.url.startsWith("packages/staging/")) {
          const ext = getPathExtension(item.url);
          finalPath = `packages/${pkg.id}/${crypto.randomUUID().slice(0, 8)}.${ext}`;
          try {
            await moveImage("package-images", item.url, finalPath);
          } catch (moveErr) {
            logQueryError("createPaquete:moveImage", moveErr);
            finalPath = item.url;
          }
        }

        imageRows.push({
          package_id: pkg.id,
          url: finalPath,
          is_primary: i === 0,
          display_order: i,
          alt_text: item.altText?.trim() || null,
        });
      }

      const { error: piError } = await adminClient.from("package_images").insert(imageRows);

      if (piError) {
        return { success: false, error: mapSupabaseError(piError, locale) };
      }
    }

    revalidatePaquetePaths(slug);
    redirect(`/${locale}/admin/paquetes`);
  },
);

/* ──────────────────────────────────────────────
 * Update
 * ────────────────────────────────────────────── */

export const updatePaquete = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;
    if (!id) {
      return { success: false, error: "ID de paquete no proporcionado." };
    }

    let rawDestinationIds: unknown;
    let rawImages: unknown;
    let rawItinerary: unknown;
    let rawTags: unknown;

    try {
      rawDestinationIds = JSON.parse((formData.get("destination_ids") as string) || "[]");
      rawImages = parseGalleryItems(formData);
      rawItinerary = parseItineraryItems(formData);
      rawTags = JSON.parse((formData.get("tags") as string) || "[]");
    } catch {
      return {
        success: false,
        error: "Error al procesar los datos del formulario.",
      };
    }

    const rawMinTravelers = parseInt((formData.get("min_travelers") as string) || "1", 10);

    const parsed = paqueteSchema.safeParse({
      title: formData.get("title"),
      slug: formData.get("slug") || undefined,
      description: formData.get("description"),
      includes: formData.get("includes"),
      excludes: formData.get("excludes"),
      duration_days: parseInt(formData.get("duration_days") as string, 10),
      is_national: formData.get("is_national") === "on",
      includes_flights: formData.get("includes_flights") === "on",
      tags: rawTags,
      price_cop: parseFloat(formData.get("price_cop") as string),
      is_active: formData.get("is_active") === "on",
      publish_now: formData.get("publish_now") === "on",
      meta_title: formData.get("meta_title"),
      meta_description: formData.get("meta_description"),
      video_url: formData.get("video_url") ?? "",
      provider_id: formData.get("provider_id") ?? "",
      departure_city: formData.get("departure_city") ?? "",
      season_label: formData.get("season_label") ?? "",
      valid_from: formData.get("valid_from") ?? "",
      valid_until: formData.get("valid_until") ?? "",
      min_travelers: Number.isNaN(rawMinTravelers) ? 1 : rawMinTravelers,
      itinerary: rawItinerary,
      destination_ids: rawDestinationIds,
      images: rawImages,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return {
        success: false,
        error: issue?.message ?? "Datos inválidos.",
        field: issue?.path[0]?.toString(),
      };
    }

    const input = parsed.data;
    const slug =
      (input.slug && input.slug.length > 0 ? input.slug : slugify(input.title)) ||
      slugify(input.title);

    const { data: existingSlug } = await adminClient
      .from("travel_packages")
      .select("id")
      .eq("slug", slug)
      .is("deleted_at", null)
      .neq("id", id)
      .maybeSingle();

    if (existingSlug) {
      return { success: false, error: "Ya existe otro paquete con ese slug.", field: "slug" };
    }

    const [{ data: currentPkg }, { data: oldImageRows }] = await Promise.all([
      adminClient.from("travel_packages").select("slug, published_at").eq("id", id).maybeSingle(),
      adminClient.from("package_images").select("url").eq("package_id", id),
    ]);

    const nextPublishedAt = input.publish_now
      ? (currentPkg?.published_at ?? new Date().toISOString())
      : null;

    const { error: updateError } = await adminClient
      .from("travel_packages")
      .update({
        title: input.title,
        slug,
        description: input.description,
        what_includes: input.includes,
        what_excludes: input.excludes,
        duration_days: input.duration_days,
        is_national: input.is_national,
        includes_flights: input.includes_flights,
        tags: input.tags,
        price: input.price_cop,
        is_active: input.is_active,
        published_at: nextPublishedAt,
        meta_title: input.meta_title,
        meta_description: input.meta_description,
        video_url: input.video_url,
        provider_id: input.provider_id,
        departure_city: input.departure_city,
        season_label: input.season_label,
        valid_from: input.valid_from,
        valid_until: input.valid_until,
        min_travelers: input.min_travelers,
        itinerary: input.itinerary.map((d, idx) => ({ ...d, day: idx + 1 })),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      return { success: false, error: mapSupabaseError(updateError, locale) };
    }

    const { error: delPdError } = await adminClient
      .from("package_destinations")
      .delete()
      .eq("package_id", id);

    if (delPdError) {
      return { success: false, error: mapSupabaseError(delPdError, locale) };
    }

    const { error: pdError } = await adminClient.from("package_destinations").insert(
      input.destination_ids.map((destId, i) => ({
        package_id: id,
        destination_id: destId,
        display_order: i,
      })),
    );

    if (pdError) {
      return { success: false, error: mapSupabaseError(pdError, locale) };
    }

    const { error: delPiError } = await adminClient
      .from("package_images")
      .delete()
      .eq("package_id", id);

    if (delPiError) {
      return { success: false, error: mapSupabaseError(delPiError, locale) };
    }

    const keptPaths = new Set<string>();

    if (input.images.length > 0) {
      const imageRows: {
        package_id: string;
        url: string;
        is_primary: boolean;
        display_order: number;
        alt_text: string | null;
      }[] = [];

      for (let i = 0; i < input.images.length; i++) {
        const item = input.images[i];
        let finalPath = item.url;

        if (item.url.startsWith("packages/staging/")) {
          const ext = getPathExtension(item.url);
          finalPath = `packages/${id}/${crypto.randomUUID().slice(0, 8)}.${ext}`;
          try {
            await moveImage("package-images", item.url, finalPath);
          } catch (moveErr) {
            logQueryError("updatePaquete:moveImage", moveErr);
            finalPath = item.url;
          }
        }

        keptPaths.add(finalPath);
        imageRows.push({
          package_id: id,
          url: finalPath,
          is_primary: i === 0,
          display_order: i,
          alt_text: item.altText?.trim() || null,
        });
      }

      const { error: piError } = await adminClient.from("package_images").insert(imageRows);

      if (piError) {
        return { success: false, error: mapSupabaseError(piError, locale) };
      }
    }

    // Clean up any removed images from storage
    const removedPaths = (oldImageRows ?? [])
      .map((row) => row.url)
      .filter((url) => !keptPaths.has(url));

    for (const removedPath of removedPaths) {
      try {
        await deleteImage("package-images", removedPath);
      } catch (delErr) {
        logQueryError("updatePaquete:deleteRemovedImage", delErr);
      }
    }

    revalidatePaquetePaths(slug);
    if (currentPkg?.slug && currentPkg.slug !== slug) {
      revalidatePaquetePaths(currentPkg.slug);
    }
    redirect(`/${locale}/admin/paquetes`);
  },
);

/* ──────────────────────────────────────────────
 * Delete (soft)
 * ────────────────────────────────────────────── */

export const deletePaquete = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;

    if (!id) {
      return { success: false, error: "ID de paquete no proporcionado." };
    }

    const { data: pkg } = await adminClient
      .from("travel_packages")
      .select("slug")
      .eq("id", id)
      .single();

    const { error } = await adminClient
      .from("travel_packages")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidatePaquetePaths(pkg?.slug);
    redirect(`/${locale}/admin/paquetes`);
  },
);

/* ──────────────────────────────────────────────
 * Toggle Publish
 * ────────────────────────────────────────────── */

export const togglePublish = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;

    if (!id) {
      return { success: false, error: "ID de paquete no proporcionado." };
    }

    const { data: pkg, error: fetchError } = await adminClient
      .from("travel_packages")
      .select("slug, published_at")
      .eq("id", id)
      .single();

    if (fetchError) {
      return { success: false, error: mapSupabaseError(fetchError, locale) };
    }

    const isPublishing = !pkg?.published_at;

    const { error: updateError } = await adminClient
      .from("travel_packages")
      .update({
        published_at: isPublishing ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      return { success: false, error: mapSupabaseError(updateError, locale) };
    }

    revalidatePaquetePaths(pkg?.slug);
    return { success: true };
  },
);

/* ──────────────────────────────────────────────
 * Image Upload
 * ────────────────────────────────────────────── */

export type UploadImageResult = {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
};

export async function uploadPaqueteImage(
  _prev: UploadImageResult | null,
  formData: FormData,
): Promise<UploadImageResult> {
  const userClient = await createClient();
  const locale = (await cookies()).get("NEXT_LOCALE")?.value ?? "es";
  await requireAdmin(userClient, locale);

  const file = formData.get("file") as File | null;

  if (!file || file.size === 0) {
    return { success: false, error: "Selecciona una imagen." };
  }

  if (file.size > 5 * 1024 * 1024) {
    return {
      success: false,
      error: "La imagen es muy grande. Máximo 5 MB.",
    };
  }

  const detectedExt = await validateImageMagicBytes(file);
  if (!detectedExt || !["jpg", "png", "webp"].includes(detectedExt)) {
    return {
      success: false,
      error: "Formato no soportado. Usa JPEG, PNG o WebP.",
    };
  }

  try {
    const stagingPath = `packages/staging/${crypto.randomUUID()}.${detectedExt}`;
    const path = await uploadImage("package-images", file, stagingPath);
    const url = getPublicUrl("package-images", path);
    return { success: true, path, url };
  } catch (err) {
    logQueryError("uploadPaqueteImage", err);
    return {
      success: false,
      error: mapSupabaseError(err, locale),
    };
  }
}
