"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { routing } from "@/lib/i18n/routing";
import { providerSchema } from "@/lib/validation/schemas";
import { withAdminAction } from "./_shared";
import type { ActionResult } from "@/types";

function revalidateProveedorPaths() {
  for (const loc of routing.locales) {
    revalidatePath(`/${loc}/admin/proveedores`);
    revalidatePath(`/${loc}/admin/paquetes`);
  }
}

export const createProveedor = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const rawCommission = (formData.get("commission_pct") as string | null)?.trim() ?? "";

    const parsed = providerSchema.safeParse({
      name: formData.get("name"),
      contact_name: formData.get("contact_name") ?? "",
      contact_email: formData.get("contact_email") ?? "",
      contact_phone: formData.get("contact_phone") ?? "",
      website_url: formData.get("website_url") ?? "",
      commission_pct: rawCommission === "" ? null : parseFloat(rawCommission),
      notes: formData.get("notes") ?? "",
      is_active: formData.get("is_active") === "on",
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
    const { error } = await adminClient.from("providers").insert({
      name: input.name,
      contact_name: input.contact_name,
      contact_email: input.contact_email,
      contact_phone: input.contact_phone,
      website_url: input.website_url,
      commission_pct: input.commission_pct,
      notes: input.notes,
      is_active: input.is_active,
    });

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidateProveedorPaths();
    redirect(`/${locale}/admin/proveedores`);
  },
);

export const updateProveedor = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;
    if (!id) {
      return { success: false, error: "ID de proveedor no proporcionado." };
    }

    const rawCommission = (formData.get("commission_pct") as string | null)?.trim() ?? "";

    const parsed = providerSchema.safeParse({
      name: formData.get("name"),
      contact_name: formData.get("contact_name") ?? "",
      contact_email: formData.get("contact_email") ?? "",
      contact_phone: formData.get("contact_phone") ?? "",
      website_url: formData.get("website_url") ?? "",
      commission_pct: rawCommission === "" ? null : parseFloat(rawCommission),
      notes: formData.get("notes") ?? "",
      is_active: formData.get("is_active") === "on",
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
    const { error } = await adminClient
      .from("providers")
      .update({
        name: input.name,
        contact_name: input.contact_name,
        contact_email: input.contact_email,
        contact_phone: input.contact_phone,
        website_url: input.website_url,
        commission_pct: input.commission_pct,
        notes: input.notes,
        is_active: input.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidateProveedorPaths();
    redirect(`/${locale}/admin/proveedores`);
  },
);

export const deleteProveedor = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;
    if (!id) {
      return { success: false, error: "ID de proveedor no proporcionado." };
    }

    const { error } = await adminClient
      .from("providers")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidateProveedorPaths();
    redirect(`/${locale}/admin/proveedores`);
  },
);
