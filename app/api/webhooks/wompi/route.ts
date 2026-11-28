import { NextResponse, type NextRequest } from "next/server";
import type { Json } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { centsToCop } from "@/lib/payments/calculations";
import { applyApprovedPayment } from "@/lib/payments/booking-fulfillment";
import {
  getWompiConfig,
  verifyWompiWebhookSignature,
  type WompiWebhookPayload,
} from "@/lib/payments/wompi";
import { logQueryError } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const wompi = getWompiConfig();
  if (!wompi.eventsSecret) {
    return NextResponse.json({ error: "Wompi webhook is not configured" }, { status: 503 });
  }

  let payload: WompiWebhookPayload;
  try {
    payload = (await request.json()) as WompiWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const headerChecksum = request.headers.get("x-event-checksum");
  const isValid = verifyWompiWebhookSignature(payload, headerChecksum, wompi.eventsSecret);
  if (!isValid) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  if (payload.event !== "transaction.updated") {
    return NextResponse.json({ received: true, ignored: true });
  }

  const tx = (payload.data?.transaction ?? null) as {
    id?: string;
    status?: string;
    reference?: string;
    amount_in_cents?: number;
    currency?: string;
  } | null;

  if (!tx?.reference || !tx.status) {
    return NextResponse.json({ received: true, ignored: true });
  }

  try {
    const adminClient = createAdminClient();
    const { data: paymentRow, error } = await adminClient
      .from("payments")
      .select("id, booking_id, kind, amount_cop, currency, status")
      .eq("provider_reference", tx.reference)
      .maybeSingle();

    if (error) {
      logQueryError("api/webhooks/wompi:lookupPayment", error);
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    if (!paymentRow) {
      return NextResponse.json({ received: true, unknownReference: true });
    }

    const txStatus = tx.status.toUpperCase();
    if (txStatus === "APPROVED") {
      const paidCop = typeof tx.amount_in_cents === "number" ? centsToCop(tx.amount_in_cents) : 0;
      if (tx.currency !== "COP" || paidCop !== paymentRow.amount_cop) {
        logQueryError(
          "api/webhooks/wompi:amountMismatch",
          new Error(
            `Expected ${paymentRow.amount_cop} ${paymentRow.currency}, received ${paidCop} ${tx.currency ?? "?"}`,
          ),
        );
        return NextResponse.json({ error: "Amount verification failed" }, { status: 400 });
      }

      await applyApprovedPayment({
        bookingId: paymentRow.booking_id,
        provider: "wompi",
        providerReference: tx.reference,
        providerTransactionId: tx.id ?? null,
        kind: paymentRow.kind as "deposit" | "balance" | "full",
        amountCop: paymentRow.amount_cop,
        rawWebhookPayload: payload as unknown as Json,
      });

      return NextResponse.json({ received: true, status: "approved" });
    }

    if (txStatus === "DECLINED" || txStatus === "VOIDED" || txStatus === "ERROR") {
      await adminClient
        .from("payments")
        .update({
          status: txStatus.toLowerCase(),
          provider_transaction_id: tx.id ?? null,
          raw_webhook_payload: payload as unknown as Json,
        })
        .eq("id", paymentRow.id)
        .eq("status", "pending");
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    logQueryError("api/webhooks/wompi", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
