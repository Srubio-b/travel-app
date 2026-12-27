import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getUserRole } from "@/lib/auth/utils";
import { createIpRateLimiter } from "@/lib/security/rate-limit";
import { readJsonBodyWithLimit, verifySameOrigin } from "@/lib/security/http";
import { wompiCheckoutRequestSchema } from "@/lib/validation/schemas";
import { computePaymentSummary, copToCents } from "@/lib/payments/calculations";
import {
  WOMPI_CHECKOUT_URL,
  buildWompiIntegritySignature,
  getWompiConfig,
} from "@/lib/payments/wompi";
import { buildWhatsAppUrl, SITE_URL } from "@/lib/config/site";
import { formatCOP } from "@/lib/format/currency";
import { logQueryError } from "@/lib/logger";

const limiter = createIpRateLimiter(60_000, 20);
const MAX_PENDING_WOMPI_PAYMENTS = 10;
const REUSE_PENDING_WINDOW_MS = 15 * 60_000;

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const ip = limiter.getClientIp(request.headers);
  const rate = limiter.check(ip);
  if (rate.limited) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, 8_192);
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = wompiCheckoutRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const { booking_code, kind, locale } = parsed.data;
  const normalizedCode = booking_code.toUpperCase();

  try {
    const adminClient = createAdminClient();
    const { data: booking, error } = await adminClient
      .from("bookings")
      .select(
        "id, booking_code, user_id, client_name, client_email, total_cop, deposit_cop, amount_paid_cop, status, travel_packages(title)",
      )
      .eq("booking_code", normalizedCode)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) {
      logQueryError("api/payments/wompi/checkout:lookup", error);
      return NextResponse.json({ error: "Unable to load booking" }, { status: 500 });
    }

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const summary = computePaymentSummary(booking);
    if (summary.isCancelled || summary.remainingCop <= 0) {
      return NextResponse.json(
        { error: "Booking has no remaining balance or is cancelled" },
        { status: 409 },
      );
    }

    let amountCop = summary.remainingCop;
    if (kind === "deposit" && summary.depositRemainingCop > 0) {
      amountCop = summary.depositRemainingCop;
    }

    if (amountCop < 1000) {
      return NextResponse.json({ error: "Invalid payment amount" }, { status: 409 });
    }

    const pkgRelation = booking.travel_packages as { title: string } | { title: string }[] | null;
    const pkgTitle = Array.isArray(pkgRelation)
      ? (pkgRelation[0]?.title ?? "Plan turístico")
      : (pkgRelation?.title ?? "Plan turístico");

    const wompi = getWompiConfig();
    if (!wompi.isCheckoutConfigured || !wompi.publicKey || !wompi.integritySecret) {
      const whatsappMessage =
        locale === "en"
          ? `Hi L&A Viajes, I would like to pay ${formatCOP(amountCop)} (${kind}) for my booking ${booking.booking_code} (${pkgTitle}).`
          : `Hola L&A Viajes, quiero confirmar el pago de ${formatCOP(amountCop)} (${kind === "deposit" ? "abono" : kind === "balance" ? "saldo" : "pago total"}) para mi reserva ${booking.booking_code} (${pkgTitle}).`;

      return NextResponse.json({
        configured: false,
        amountCop,
        whatsappFallbackUrl: buildWhatsAppUrl(whatsappMessage),
      });
    }

    // Only expose customer PII to Wompi prefill fields for authorized owner/admin callers
    let includeCustomerPii = false;
    try {
      const userClient = await createClient();
      const { user, role } = await getUserRole(userClient);
      includeCustomerPii = Boolean(user && (role === "admin" || user.id === booking.user_id));
    } catch {
      includeCustomerPii = false;
    }

    // Reuse recent pending payment attempt or cap pending floods
    const { data: pendingPayments } = await adminClient
      .from("payments")
      .select("provider_reference, kind, amount_cop, created_at")
      .eq("booking_id", booking.id)
      .eq("provider", "wompi")
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    const pendingList = pendingPayments ?? [];
    const reusableCutoff = Date.now() - REUSE_PENDING_WINDOW_MS;
    const reusable = pendingList.find(
      (p) =>
        p.kind === kind &&
        p.amount_cop === amountCop &&
        new Date(p.created_at).getTime() >= reusableCutoff,
    );

    let providerReference: string;
    if (reusable) {
      providerReference = reusable.provider_reference;
    } else {
      if (pendingList.length >= MAX_PENDING_WOMPI_PAYMENTS) {
        return NextResponse.json(
          { error: "Too many pending payment attempts" },
          { status: 429, headers: { "Retry-After": "300" } },
        );
      }

      const referenceSuffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
      providerReference = `${booking.booking_code}-${kind.toUpperCase()}-${referenceSuffix}`;

      const { error: insertErr } = await adminClient.from("payments").insert({
        booking_id: booking.id,
        provider: "wompi",
        provider_reference: providerReference,
        kind,
        amount_cop: amountCop,
        currency: "COP",
        status: "pending",
      });

      if (insertErr) {
        logQueryError("api/payments/wompi/checkout:insertPayment", insertErr);
        return NextResponse.json({ error: "Could not initialize payment" }, { status: 500 });
      }
    }

    const amountInCents = copToCents(amountCop);
    const integritySignature = buildWompiIntegritySignature({
      reference: providerReference,
      amountInCents,
      currency: "COP",
      integritySecret: wompi.integritySecret,
    });

    const redirectUrl = `${SITE_URL}/${locale}/reservar/${encodeURIComponent(
      booking.booking_code,
    )}?wompi=callback`;

    return NextResponse.json({
      configured: true,
      actionUrl: WOMPI_CHECKOUT_URL,
      fields: {
        "public-key": wompi.publicKey,
        currency: "COP",
        "amount-in-cents": String(amountInCents),
        reference: providerReference,
        "signature:integrity": integritySignature,
        "redirect-url": redirectUrl,
        ...(includeCustomerPii
          ? {
              "customer-data:email": booking.client_email,
              "customer-data:full-name": booking.client_name,
            }
          : {}),
      },
    });
  } catch (err) {
    logQueryError("api/payments/wompi/checkout", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
