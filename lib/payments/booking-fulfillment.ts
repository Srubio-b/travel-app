import "server-only";
import type { Json } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { logQueryError } from "@/lib/logger";
import { sendBookingReceiptEmail } from "@/lib/payments/receipt-email";

export interface ApplyApprovedPaymentInput {
  bookingId: string;
  provider: "wompi" | "manual_transfer" | "manual_cash";
  providerReference: string;
  providerTransactionId?: string | null;
  kind: "deposit" | "balance" | "full";
  amountCop: number;
  rawWebhookPayload?: Json | null;
  locale?: string;
}

export async function applyApprovedPayment(input: ApplyApprovedPaymentInput): Promise<{
  ok: boolean;
  alreadyApproved?: boolean;
  amountPaidCop?: number;
  newStatus?: string;
}> {
  const adminClient = createAdminClient();
  const nowIso = new Date().toISOString();

  // Check if a payment row with this reference already exists
  const { data: existingPayment } = await adminClient
    .from("payments")
    .select("id, status, provider_transaction_id")
    .eq("provider_reference", input.providerReference)
    .maybeSingle();

  if (existingPayment?.status === "approved") {
    return { ok: true, alreadyApproved: true };
  }

  if (existingPayment) {
    const { error: updatePayErr } = await adminClient
      .from("payments")
      .update({
        status: "approved",
        provider_transaction_id:
          input.providerTransactionId ?? existingPayment.provider_transaction_id,
        raw_webhook_payload: input.rawWebhookPayload ?? null,
        paid_at: nowIso,
      })
      .eq("id", existingPayment.id);

    if (updatePayErr) {
      logQueryError("applyApprovedPayment:updatePayment", updatePayErr);
      return { ok: false };
    }
  } else {
    const { error: insertPayErr } = await adminClient.from("payments").insert({
      booking_id: input.bookingId,
      provider: input.provider,
      provider_reference: input.providerReference,
      provider_transaction_id: input.providerTransactionId ?? null,
      kind: input.kind,
      amount_cop: input.amountCop,
      currency: "COP",
      status: "approved",
      raw_webhook_payload: input.rawWebhookPayload ?? null,
      paid_at: nowIso,
    });

    if (insertPayErr) {
      logQueryError("applyApprovedPayment:insertPayment", insertPayErr);
      return { ok: false };
    }
  }

  // Recompute authoritative sum from approved payments
  const [{ data: booking }, { data: approvedPayments }] = await Promise.all([
    adminClient
      .from("bookings")
      .select(
        "id, booking_code, package_id, user_id, client_name, client_email, travel_date, total_cop, deposit_cop, status, travel_packages(title)",
      )
      .eq("id", input.bookingId)
      .maybeSingle(),
    adminClient
      .from("payments")
      .select("amount_cop")
      .eq("booking_id", input.bookingId)
      .eq("status", "approved"),
  ]);

  if (!booking) {
    return { ok: false };
  }

  const totalPaidCop = (approvedPayments ?? []).reduce(
    (sum, row) => sum + (row.amount_cop ?? 0),
    0,
  );
  const remainingCop = Math.max(0, booking.total_cop - totalPaidCop);

  let nextStatus = booking.status;
  if (booking.status !== "cancelled" && booking.status !== "refunded") {
    if (totalPaidCop >= booking.total_cop) {
      nextStatus = "paid_in_full";
    } else if (totalPaidCop > 0) {
      nextStatus = "deposit_paid";
    } else {
      nextStatus = "pending_deposit";
    }
  }

  const { error: updateBookingErr } = await adminClient
    .from("bookings")
    .update({
      amount_paid_cop: totalPaidCop,
      status: nextStatus,
    })
    .eq("id", booking.id);

  if (updateBookingErr) {
    logQueryError("applyApprovedPayment:updateBooking", updateBookingErr);
    return { ok: false };
  }

  // Auto-sync into client_trips when the booking belongs to a registered user
  if (booking.user_id && booking.status !== "cancelled" && booking.status !== "refunded") {
    const tripStatus = remainingCop <= 0 ? "confirmed" : "upcoming";
    const bookingTag = `[${booking.booking_code}]`;

    const { data: existingTrip } = await adminClient
      .from("client_trips")
      .select("id")
      .eq("client_id", booking.user_id)
      .eq("package_id", booking.package_id)
      .ilike("notes", `%${bookingTag}%`)
      .is("deleted_at", null)
      .maybeSingle();

    if (existingTrip) {
      await adminClient
        .from("client_trips")
        .update({ status: tripStatus })
        .eq("id", existingTrip.id);
    } else {
      const todayDate = nowIso.slice(0, 10);
      await adminClient.from("client_trips").insert({
        client_id: booking.user_id,
        package_id: booking.package_id,
        booking_date: todayDate,
        trip_start: booking.travel_date ?? todayDate,
        trip_end: null,
        status: tripStatus,
        notes: `Reserva ${bookingTag} · Pago confirmado en plataforma.`,
      });
    }
  }

  // Send receipt email best-effort
  const pkgRelation = booking.travel_packages as { title: string } | { title: string }[] | null;
  const packageTitle = Array.isArray(pkgRelation)
    ? (pkgRelation[0]?.title ?? "Plan turístico")
    : (pkgRelation?.title ?? "Plan turístico");

  await sendBookingReceiptEmail({
    to: booking.client_email,
    clientName: booking.client_name,
    bookingCode: booking.booking_code,
    packageTitle,
    paidNowCop: input.amountCop,
    totalPaidCop,
    totalCop: booking.total_cop,
    remainingCop,
    providerReference: input.providerReference,
    locale: input.locale,
  });

  return {
    ok: true,
    alreadyApproved: false,
    amountPaidCop: totalPaidCop,
    newStatus: nextStatus,
  };
}
