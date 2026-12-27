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
import { destinoSchema } from "@/lib/validation/schemas";
import { withAdminAction } from "./_shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { ActionResult } from "@/types";

function getPathExtension(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase();
  return ext && ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "webp";
}

function revalidateDestinoPaths(slug?: string) {
  for (const loc of routing.locales) {
    revalidatePath(`/${loc}/admin/destinos`);
    revalidatePath(`/${loc}`);
    revalidatePath(`/${loc}/destinos`);
    revalidatePath(`/${loc}/paquetes`);
    if (slug) {
      revalidatePath(`/${loc}/destinos/${slug}`);
    }
  }
  revalidatePath("/sitemap.xml");
}

/* ──────────────────────────────────────────────
 * Create
 * ────────────────────────────────────────────── */

export const createDestino = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const parsed = destinoSchema.safeParse({
      name: formData.get("name"),
      slug: formData.get("slug") || undefined,
      description: formData.get("description"),
      country: formData.get("country"),
      region: formData.get("region"),
      image_url: formData.get("image_url"),
      hero_image_url: formData.get("hero_image_url"),
      video_url: formData.get("video_url") ?? "",
      is_active: formData.get("is_active") === "on",
      meta_title: formData.get("meta_title"),
      meta_description: formData.get("meta_description"),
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
      (input.slug && input.slug.length > 0 ? input.slug : slugify(input.name)) ||
      slugify(input.name);

    const { data: existing } = await adminClient
      .from("destinations")
      .select("id")
      .eq("slug", slug)
      .is("deleted_at", null)
      .maybeSingle();

    if (existing) {
      return {
        success: false,
        error: "Ya existe un destino con ese slug.",
        field: "slug",
      };
    }

    const { data, error } = await adminClient
      .from("destinations")
      .insert({
        name: input.name,
        slug,
        description: input.description,
        country: input.country,
        region: input.region,
        image_url: input.image_url,
        hero_image_url: input.hero_image_url,
        video_url: input.video_url,
        is_active: input.is_active,
        meta_title: input.meta_title,
        meta_description: input.meta_description,
      })
      .select("id")
      .single();

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    const postMoves: { image_url?: string; hero_image_url?: string } = {};

    if (data && input.image_url?.startsWith("destinations/staging/")) {
      const ext = getPathExtension(input.image_url);
      const finalPath = `destinations/${data.id}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      try {
        await moveImage("package-images", input.image_url, finalPath);
        postMoves.image_url = finalPath;
      } catch (moveErr) {
        logQueryError("createDestino:moveImage", moveErr);
      }
    }

    if (data && input.hero_image_url?.startsWith("destinations/staging/")) {
      const ext = getPathExtension(input.hero_image_url);
      const finalHeroPath = `destinations/${data.id}-hero-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      try {
        await moveImage("package-images", input.hero_image_url, finalHeroPath);
        postMoves.hero_image_url = finalHeroPath;
      } catch (moveErr) {
        logQueryError("createDestino:moveHeroImage", moveErr);
      }
    }

    if (data && (postMoves.image_url || postMoves.hero_image_url)) {
      await adminClient.from("destinations").update(postMoves).eq("id", data.id);
    }

    revalidateDestinoPaths(slug);
    redirect(`/${locale}/admin/destinos`);
  },
);

/* ──────────────────────────────────────────────
 * Update
 * ────────────────────────────────────────────── */

export const updateDestino = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;
    if (!id) {
      return { success: false, error: "ID de destino no proporcionado." };
    }

    const parsed = destinoSchema.safeParse({
      name: formData.get("name"),
      slug: formData.get("slug") || undefined,
      description: formData.get("description"),
      country: formData.get("country"),
      region: formData.get("region"),
      image_url: formData.get("image_url"),
      hero_image_url: formData.get("hero_image_url"),
      video_url: formData.get("video_url") ?? "",
      is_active: formData.get("is_active") === "on",
      meta_title: formData.get("meta_title"),
      meta_description: formData.get("meta_description"),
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
      (input.slug && input.slug.length > 0 ? input.slug : slugify(input.name)) ||
      slugify(input.name);

    const { data: existing } = await adminClient
      .from("destinations")
      .select("id")
      .eq("slug", slug)
      .is("deleted_at", null)
      .neq("id", id)
      .maybeSingle();

    if (existing) {
      return {
        success: false,
        error: "Ya existe otro destino con ese slug.",
        field: "slug",
      };
    }

    const { data: previousDest } = await adminClient
      .from("destinations")
      .select("slug, image_url, hero_image_url")
      .eq("id", id)
      .maybeSingle();

    let finalImagePath = input.image_url;
    let finalHeroImagePath = input.hero_image_url;

    if (input.image_url?.startsWith("destinations/staging/")) {
      const ext = getPathExtension(input.image_url);
      const targetPath = `destinations/${id}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      try {
        await moveImage("package-images", input.image_url, targetPath);
        finalImagePath = targetPath;
      } catch (moveErr) {
        logQueryError("updateDestino:moveImage", moveErr);
      }
    }

    if (input.hero_image_url?.startsWith("destinations/staging/")) {
      const ext = getPathExtension(input.hero_image_url);
      const targetHeroPath = `destinations/${id}-hero-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      try {
        await moveImage("package-images", input.hero_image_url, targetHeroPath);
        finalHeroImagePath = targetHeroPath;
      } catch (moveErr) {
        logQueryError("updateDestino:moveHeroImage", moveErr);
      }
    }

    const { error } = await adminClient
      .from("destinations")
      .update({
        name: input.name,
        slug,
        description: input.description,
        country: input.country,
        region: input.region,
        image_url: finalImagePath,
        hero_image_url: finalHeroImagePath,
        video_url: input.video_url,
        is_active: input.is_active,
        meta_title: input.meta_title,
        meta_description: input.meta_description,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    if (previousDest?.image_url && previousDest.image_url !== finalImagePath) {
      try {
        await deleteImage("package-images", previousDest.image_url);
      } catch (delErr) {
        logQueryError("updateDestino:deleteOldImage", delErr);
      }
    }

    if (previousDest?.hero_image_url && previousDest.hero_image_url !== finalHeroImagePath) {
      try {
        await deleteImage("package-images", previousDest.hero_image_url);
      } catch (delErr) {
        logQueryError("updateDestino:deleteOldHeroImage", delErr);
      }
    }

    revalidateDestinoPaths(slug);
    if (previousDest?.slug && previousDest.slug !== slug) {
      revalidateDestinoPaths(previousDest.slug);
    }
    redirect(`/${locale}/admin/destinos`);
  },
);

/* ──────────────────────────────────────────────
 * Delete (soft)
 * ────────────────────────────────────────────── */

export const deleteDestino = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;

    if (!id) {
      return { success: false, error: "ID de destino no proporcionado." };
    }

    const { data: dest } = await adminClient
      .from("destinations")
      .select("slug")
      .eq("id", id)
      .single();

    const { error } = await adminClient
      .from("destinations")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidateDestinoPaths(dest?.slug);
    redirect(`/${locale}/admin/destinos`);
  },
);

/* ──────────────────────────────────────────────
 * Toggle Active
 * ────────────────────────────────────────────── */

export const toggleActiveDestino = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;

    if (!id) {
      return { success: false, error: "ID de destino no proporcionado." };
    }

    const { data: dest, error: fetchError } = await adminClient
      .from("destinations")
      .select("slug, is_active")
      .eq("id", id)
      .single();

    if (fetchError) {
      return { success: false, error: mapSupabaseError(fetchError, locale) };
    }

    const { error: updateError } = await adminClient
      .from("destinations")
      .update({
        is_active: !dest.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      return { success: false, error: mapSupabaseError(updateError, locale) };
    }

    revalidateDestinoPaths(dest?.slug);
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

export async function uploadDestinoImage(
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
    const stagingPath = `destinations/staging/${crypto.randomUUID()}.${detectedExt}`;
    const path = await uploadImage("package-images", file, stagingPath);
    const url = getPublicUrl("package-images", path);
    return { success: true, path, url };
  } catch (err) {
    logQueryError("uploadDestinoImage", err);
    return {
      success: false,
      error: mapSupabaseError(err, locale),
    };
  }
}
