"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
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
import { guideSchema } from "@/lib/validation/schemas";
import { withAdminAction } from "./_shared";
import type { ActionResult } from "@/types";
import type { UploadImageResult } from "./destinos";

function getPathExtension(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase();
  return ext && ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "webp";
}

function revalidateGuiaPaths(slug?: string) {
  for (const loc of routing.locales) {
    revalidatePath(`/${loc}/admin/guias`);
    revalidatePath(`/${loc}/guias`);
    if (slug) {
      revalidatePath(`/${loc}/guias/${slug}`);
    }
  }
  revalidatePath("/sitemap.xml");
}

export const createGuia = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const rawReadingTime = parseInt((formData.get("reading_time_min") as string) || "4", 10);

    const parsed = guideSchema.safeParse({
      title: formData.get("title"),
      slug: formData.get("slug") || undefined,
      excerpt: formData.get("excerpt"),
      content: formData.get("content"),
      cover_image_url: formData.get("cover_image_url"),
      destination_id: formData.get("destination_id") ?? "",
      reading_time_min: Number.isNaN(rawReadingTime) ? 4 : rawReadingTime,
      meta_title: formData.get("meta_title"),
      meta_description: formData.get("meta_description"),
      is_active: formData.get("is_active") === "on",
      publish_now: formData.get("publish_now") === "on",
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
      .from("travel_guides")
      .select("id")
      .eq("slug", slug)
      .is("deleted_at", null)
      .maybeSingle();

    if (existing) {
      return { success: false, error: "Ya existe una guía con ese slug.", field: "slug" };
    }

    const { data, error } = await adminClient
      .from("travel_guides")
      .insert({
        title: input.title,
        slug,
        excerpt: input.excerpt,
        content: input.content,
        cover_image_url: input.cover_image_url,
        destination_id: input.destination_id,
        reading_time_min: input.reading_time_min,
        meta_title: input.meta_title,
        meta_description: input.meta_description,
        is_active: input.is_active,
        published_at: input.publish_now ? new Date().toISOString() : null,
      })
      .select("id")
      .single();

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    if (data && input.cover_image_url?.startsWith("guides/staging/")) {
      const ext = getPathExtension(input.cover_image_url);
      const finalPath = `guides/${data.id}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      try {
        await moveImage("package-images", input.cover_image_url, finalPath);
        await adminClient
          .from("travel_guides")
          .update({ cover_image_url: finalPath })
          .eq("id", data.id);
      } catch (moveErr) {
        logQueryError("createGuia:moveImage", moveErr);
      }
    }

    revalidateGuiaPaths(slug);
    redirect(`/${locale}/admin/guias`);
  },
);

export const updateGuia = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;
    if (!id) {
      return { success: false, error: "ID de guía no proporcionado." };
    }

    const rawReadingTime = parseInt((formData.get("reading_time_min") as string) || "4", 10);

    const parsed = guideSchema.safeParse({
      title: formData.get("title"),
      slug: formData.get("slug") || undefined,
      excerpt: formData.get("excerpt"),
      content: formData.get("content"),
      cover_image_url: formData.get("cover_image_url"),
      destination_id: formData.get("destination_id") ?? "",
      reading_time_min: Number.isNaN(rawReadingTime) ? 4 : rawReadingTime,
      meta_title: formData.get("meta_title"),
      meta_description: formData.get("meta_description"),
      is_active: formData.get("is_active") === "on",
      publish_now: formData.get("publish_now") === "on",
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
      .from("travel_guides")
      .select("id")
      .eq("slug", slug)
      .is("deleted_at", null)
      .neq("id", id)
      .maybeSingle();

    if (existing) {
      return { success: false, error: "Ya existe otra guía con ese slug.", field: "slug" };
    }

    const { data: previous } = await adminClient
      .from("travel_guides")
      .select("slug, cover_image_url, published_at")
      .eq("id", id)
      .maybeSingle();

    let finalCoverPath = input.cover_image_url;
    if (input.cover_image_url?.startsWith("guides/staging/")) {
      const ext = getPathExtension(input.cover_image_url);
      const targetPath = `guides/${id}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      try {
        await moveImage("package-images", input.cover_image_url, targetPath);
        finalCoverPath = targetPath;
      } catch (moveErr) {
        logQueryError("updateGuia:moveImage", moveErr);
      }
    }

    const nextPublishedAt = input.publish_now
      ? (previous?.published_at ?? new Date().toISOString())
      : null;

    const { error } = await adminClient
      .from("travel_guides")
      .update({
        title: input.title,
        slug,
        excerpt: input.excerpt,
        content: input.content,
        cover_image_url: finalCoverPath,
        destination_id: input.destination_id,
        reading_time_min: input.reading_time_min,
        meta_title: input.meta_title,
        meta_description: input.meta_description,
        is_active: input.is_active,
        published_at: nextPublishedAt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    if (previous?.cover_image_url && previous.cover_image_url !== finalCoverPath) {
      try {
        await deleteImage("package-images", previous.cover_image_url);
      } catch (delErr) {
        logQueryError("updateGuia:deleteOldImage", delErr);
      }
    }

    revalidateGuiaPaths(slug);
    if (previous?.slug && previous.slug !== slug) {
      revalidateGuiaPaths(previous.slug);
    }
    redirect(`/${locale}/admin/guias`);
  },
);

export const deleteGuia = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;
    if (!id) {
      return { success: false, error: "ID de guía no proporcionado." };
    }

    const { data: guide } = await adminClient
      .from("travel_guides")
      .select("slug")
      .eq("id", id)
      .single();

    const { error } = await adminClient
      .from("travel_guides")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidateGuiaPaths(guide?.slug);
    redirect(`/${locale}/admin/guias`);
  },
);

export const togglePublishGuia = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;
    if (!id) {
      return { success: false, error: "ID de guía no proporcionado." };
    }

    const { data: guide, error: fetchError } = await adminClient
      .from("travel_guides")
      .select("slug, published_at")
      .eq("id", id)
      .single();

    if (fetchError) {
      return { success: false, error: mapSupabaseError(fetchError, locale) };
    }

    const { error: updateError } = await adminClient
      .from("travel_guides")
      .update({
        published_at: guide.published_at ? null : new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      return { success: false, error: mapSupabaseError(updateError, locale) };
    }

    revalidateGuiaPaths(guide.slug);
    return { success: true };
  },
);

export async function uploadGuiaImage(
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
    return { success: false, error: "La imagen es muy grande. Máximo 5 MB." };
  }

  const detectedExt = await validateImageMagicBytes(file);
  if (!detectedExt || !["jpg", "png", "webp"].includes(detectedExt)) {
    return { success: false, error: "Formato no soportado. Usa JPEG, PNG o WebP." };
  }

  try {
    const stagingPath = `guides/staging/${crypto.randomUUID()}.${detectedExt}`;
    const path = await uploadImage("package-images", file, stagingPath);
    const url = getPublicUrl("package-images", path);
    return { success: true, path, url };
  } catch (err) {
    logQueryError("uploadGuiaImage", err);
    return { success: false, error: mapSupabaseError(err, locale) };
  }
}
