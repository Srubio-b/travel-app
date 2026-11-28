"use server";

import { revalidatePath } from "next/cache";
import { withAdminAction } from "./_shared";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { routing } from "@/lib/i18n/routing";
import { departureCreateSchema } from "@/lib/validation/schemas";
import type { ActionResult } from "@/types";

function revalidatePackagePaths(packageId: string, slug?: string | null) {
  for (const loc of routing.locales) {
    revalidatePath(`/${loc}/admin/paquetes/${packageId}/editar`);
    if (slug) {
      revalidatePath(`/${loc}/paquetes/${slug}`);
    }
  }
}

export const createDeparture = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const rawPrice = String(formData.get("price_override_cop") ?? "").trim();
    const parsed = departureCreateSchema.safeParse({
      package_id: formData.get("package_id"),
      departure_date: formData.get("departure_date"),
      return_date: formData.get("return_date") ?? "",
      total_seats: Number(formData.get("total_seats") || 0),
      price_override_cop: rawPrice ? Number(rawPrice) : null,
      notes: formData.get("notes") ?? "",
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return {
        success: false,
        error: issue?.message ?? "Datos de salida inválidos.",
        field: issue?.path[0]?.toString(),
      };
    }

    const input = parsed.data;

    const { error } = await adminClient.from("package_departures").insert({
      package_id: input.package_id,
      departure_date: input.departure_date,
      return_date: input.return_date,
      total_seats: input.total_seats,
      price_override_cop: input.price_override_cop,
      notes: input.notes,
      status: "open",
    });

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    const { data: pkg } = await adminClient
      .from("travel_packages")
      .select("slug")
      .eq("id", input.package_id)
      .maybeSingle();

    revalidatePackagePaths(input.package_id, pkg?.slug);
    return { success: true };
  },
);

export const deleteDeparture = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = String(formData.get("id") ?? "").trim();
    const packageId = String(formData.get("package_id") ?? "").trim();

    if (!id || !packageId) {
      return { success: false, error: "Identificador de salida no proporcionado." };
    }

    const { data: existing } = await adminClient
      .from("package_departures")
      .select("booked_seats")
      .eq("id", id)
      .maybeSingle();

    if (existing && existing.booked_seats > 0) {
      const { error } = await adminClient
        .from("package_departures")
        .update({ status: "cancelled" })
        .eq("id", id);

      if (error) {
        return { success: false, error: mapSupabaseError(error, locale) };
      }
    } else {
      const { error } = await adminClient.from("package_departures").delete().eq("id", id);
      if (error) {
        return { success: false, error: mapSupabaseError(error, locale) };
      }
    }

    const { data: pkg } = await adminClient
      .from("travel_packages")
      .select("slug")
      .eq("id", packageId)
      .maybeSingle();

    revalidatePackagePaths(packageId, pkg?.slug);
    return { success: true };
  },
);
