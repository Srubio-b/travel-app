"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { routing } from "@/lib/i18n/routing";
import { clientTripSchema } from "@/lib/validation/schemas";
import { withAdminAction } from "./_shared";
import type { ActionResult } from "@/types";

function revalidateViajePaths() {
  for (const loc of routing.locales) {
    revalidatePath(`/${loc}/admin/viajes`);
    revalidatePath(`/${loc}/mi-cuenta/perfil`);
  }
}

export const createViaje = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const parsed = clientTripSchema.safeParse({
      client_id: formData.get("client_id"),
      package_id: formData.get("package_id"),
      booking_date: formData.get("booking_date"),
      trip_start: formData.get("trip_start"),
      trip_end: formData.get("trip_end") ?? "",
      status: formData.get("status"),
      notes: formData.get("notes") ?? "",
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
    const { error } = await adminClient.from("client_trips").insert({
      client_id: input.client_id,
      package_id: input.package_id,
      booking_date: input.booking_date,
      trip_start: input.trip_start,
      trip_end: input.trip_end,
      status: input.status,
      notes: input.notes,
    });

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidateViajePaths();
    redirect(`/${locale}/admin/viajes`);
  },
);

export const updateViaje = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;
    if (!id) {
      return { success: false, error: "ID de viaje no proporcionado." };
    }

    const parsed = clientTripSchema.safeParse({
      client_id: formData.get("client_id"),
      package_id: formData.get("package_id"),
      booking_date: formData.get("booking_date"),
      trip_start: formData.get("trip_start"),
      trip_end: formData.get("trip_end") ?? "",
      status: formData.get("status"),
      notes: formData.get("notes") ?? "",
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
      .from("client_trips")
      .update({
        client_id: input.client_id,
        package_id: input.package_id,
        booking_date: input.booking_date,
        trip_start: input.trip_start,
        trip_end: input.trip_end,
        status: input.status,
        notes: input.notes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidateViajePaths();
    redirect(`/${locale}/admin/viajes`);
  },
);

export const deleteViaje = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = formData.get("id") as string;
    if (!id) {
      return { success: false, error: "ID de viaje no proporcionado." };
    }

    const { error } = await adminClient
      .from("client_trips")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidateViajePaths();
    redirect(`/${locale}/admin/viajes`);
  },
);
