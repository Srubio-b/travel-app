"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { withAdminAction } from "./_shared";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { routing } from "@/lib/i18n/routing";
import {
  bookingCreateSchema,
  bookingUpdateSchema,
  manualPaymentSchema,
} from "@/lib/validation/schemas";
import { generateBookingCode } from "@/lib/payments/calculations";
import { applyApprovedPayment } from "@/lib/payments/booking-fulfillment";
import type { ActionResult } from "@/types";

function revalidateReservaPaths(bookingCode?: string) {
  for (const loc of routing.locales) {
    revalidatePath(`/${loc}/admin/reservas`);
    revalidatePath(`/${loc}/admin/viajes`);
    revalidatePath(`/${loc}/mi-cuenta/perfil`);
    if (bookingCode) {
      revalidatePath(`/${loc}/reservar/${bookingCode}`);
    }
  }
}

export const createReserva = withAdminAction<ActionResult>(
  async ({ locale, user, adminClient }, formData) => {
    const parsed = bookingCreateSchema.safeParse({
      package_id: formData.get("package_id"),
      departure_id: formData.get("departure_id") ?? "",
      user_id: formData.get("user_id") ?? "",
      client_name: formData.get("client_name"),
      client_email: formData.get("client_email"),
      client_phone: formData.get("client_phone"),
      client_document: formData.get("client_document") ?? "",
      travelers_count: Number(formData.get("travelers_count") || 1),
      travel_date: formData.get("travel_date") ?? "",
      total_cop: Number(formData.get("total_cop") || 0),
      deposit_cop: Number(formData.get("deposit_cop") || 0),
      internal_notes: formData.get("internal_notes") ?? "",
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

    // Auto-match registered client profile by email if user_id was not specified
    let linkedUserId = input.user_id;
    if (!linkedUserId) {
      const { data: matchedProfile } = await adminClient
        .from("profiles")
        .select("id")
        .ilike("email", input.client_email)
        .is("deleted_at", null)
        .maybeSingle();
      linkedUserId = matchedProfile?.id ?? null;
    }

    // Generate unique booking code with retry on rare collision
    let createdBooking: { id: string; booking_code: string } | null = null;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < 4; attempt++) {
      const bookingCode = generateBookingCode();
      const { data, error } = await adminClient
        .from("bookings")
        .insert({
          booking_code: bookingCode,
          package_id: input.package_id,
          departure_id: input.departure_id,
          user_id: linkedUserId,
          client_name: input.client_name,
          client_email: input.client_email,
          client_phone: input.client_phone,
          client_document: input.client_document,
          travelers_count: input.travelers_count,
          travel_date: input.travel_date,
          total_cop: input.total_cop,
          deposit_cop: input.deposit_cop,
          amount_paid_cop: 0,
          status: "pending_deposit",
          internal_notes: input.internal_notes,
          created_by: user.id,
        })
        .select("id, booking_code")
        .single();

      if (!error && data) {
        createdBooking = data;
        break;
      }

      lastError = error;
      if (error?.code !== "23505") {
        break;
      }
    }

    if (!createdBooking) {
      return { success: false, error: mapSupabaseError(lastError, locale) };
    }

    revalidateReservaPaths(createdBooking.booking_code);
    redirect(`/${locale}/admin/reservas/${createdBooking.id}/editar`);
  },
);

export const updateReserva = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = String(formData.get("id") ?? "").trim();
    if (!id) {
      return { success: false, error: "ID de reserva no proporcionado." };
    }

    const parsed = bookingUpdateSchema.safeParse({
      status: formData.get("status"),
      travelers_count: Number(formData.get("travelers_count") || 1),
      travel_date: formData.get("travel_date") ?? "",
      total_cop: Number(formData.get("total_cop") || 0),
      deposit_cop: Number(formData.get("deposit_cop") || 0),
      internal_notes: formData.get("internal_notes") ?? "",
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
    const { data: updated, error } = await adminClient
      .from("bookings")
      .update({
        status: input.status,
        travelers_count: input.travelers_count,
        travel_date: input.travel_date,
        total_cop: input.total_cop,
        deposit_cop: input.deposit_cop,
        internal_notes: input.internal_notes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("booking_code")
      .maybeSingle();

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    revalidateReservaPaths(updated?.booking_code);
    redirect(`/${locale}/admin/reservas`);
  },
);

export const cancelReserva = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const id = String(formData.get("id") ?? "").trim();
    if (!id) {
      return { success: false, error: "ID de reserva no proporcionado." };
    }

    const { data: existing } = await adminClient
      .from("bookings")
      .select("booking_code, status, departure_id, travelers_count")
      .eq("id", id)
      .maybeSingle();

    const { data: booking, error } = await adminClient
      .from("bookings")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("booking_code")
      .maybeSingle();

    if (error) {
      return { success: false, error: mapSupabaseError(error, locale) };
    }

    if (
      existing &&
      existing.status !== "cancelled" &&
      existing.status !== "refunded" &&
      existing.departure_id
    ) {
      const { data: dep } = await adminClient
        .from("package_departures")
        .select("booked_seats, total_seats, status")
        .eq("id", existing.departure_id)
        .maybeSingle();

      if (dep) {
        const nextBooked = Math.max(0, dep.booked_seats - existing.travelers_count);
        const nextStatus = dep.status === "sold_out" ? "open" : dep.status;
        await adminClient
          .from("package_departures")
          .update({
            booked_seats: nextBooked,
            status: nextStatus,
          })
          .eq("id", existing.departure_id);
      }
    }

    revalidateReservaPaths(booking?.booking_code ?? existing?.booking_code);
    return { success: true };
  },
);

export const recordManualPayment = withAdminAction<ActionResult>(
  async ({ locale, adminClient }, formData) => {
    const parsed = manualPaymentSchema.safeParse({
      booking_id: formData.get("booking_id"),
      provider: formData.get("provider"),
      kind: formData.get("kind"),
      amount_cop: Number(formData.get("amount_cop") || 0),
      provider_reference: formData.get("provider_reference") ?? "",
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return {
        success: false,
        error: issue?.message ?? "Datos inválidos para registrar el pago.",
        field: issue?.path[0]?.toString(),
      };
    }

    const input = parsed.data;
    const { data: booking, error: fetchErr } = await adminClient
      .from("bookings")
      .select("id, booking_code, status")
      .eq("id", input.booking_id)
      .is("deleted_at", null)
      .maybeSingle();

    if (fetchErr || !booking) {
      return { success: false, error: "Reserva no encontrada." };
    }

    if (booking.status === "cancelled" || booking.status === "refunded") {
      return { success: false, error: "No es posible registrar pagos en una reserva cancelada." };
    }

    const suffix = crypto.randomUUID().slice(0, 6).toUpperCase();
    const reference = input.provider_reference?.trim() || `MAN-${booking.booking_code}-${suffix}`;

    const result = await applyApprovedPayment({
      bookingId: booking.id,
      provider: input.provider,
      providerReference: reference,
      kind: input.kind,
      amountCop: input.amount_cop,
      locale,
    });

    if (!result.ok) {
      return {
        success: false,
        error: "No se pudo registrar el pago manual. Verifica que la referencia no esté duplicada.",
      };
    }

    revalidateReservaPaths(booking.booking_code);
    revalidatePath(`/${locale}/admin/reservas/${booking.id}/editar`);
    return { success: true };
  },
);
