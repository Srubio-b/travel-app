import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { createIpRateLimiter } from "@/lib/security/rate-limit";
import { directBookingSchema } from "@/lib/validation/schemas";
import { computeDepositCop, generateBookingCode } from "@/lib/payments/calculations";
import { logQueryError } from "@/lib/logger";

const limiter = createIpRateLimiter(60_000, 10);

export async function POST(request: NextRequest) {
  const ip = limiter.getClientIp(request.headers);
  if (limiter.isLimited(ip)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = directBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de reserva inválidos." },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const locale = request.headers.get("accept-language")?.toLowerCase().startsWith("en")
    ? "en"
    : "es";

  try {
    const adminClient = createAdminClient();
    const { data: departure, error: depErr } = await adminClient
      .from("package_departures")
      .select(
        "id, package_id, departure_date, total_seats, booked_seats, price_override_cop, status, travel_packages(id, price, is_active, published_at, deleted_at)",
      )
      .eq("id", input.departure_id)
      .maybeSingle();

    if (depErr || !departure) {
      return NextResponse.json({ error: "Salida fija no encontrada." }, { status: 404 });
    }

    const pkg = departure.travel_packages as {
      id: string;
      price: number;
      is_active: boolean;
      published_at: string | null;
      deleted_at: string | null;
    } | null;

    if (!pkg || !pkg.is_active || !pkg.published_at || pkg.deleted_at) {
      return NextResponse.json({ error: "El paquete ya no está disponible." }, { status: 409 });
    }

    if (
      departure.status !== "open" ||
      departure.booked_seats + input.travelers_count > departure.total_seats
    ) {
      return NextResponse.json(
        { error: "No hay suficientes cupos disponibles para esta fecha." },
        { status: 409 },
      );
    }

    // Check logged-in user or matching profile email
    let linkedUserId: string | null = null;
    try {
      const userClient = await createClient();
      const {
        data: { user },
      } = await userClient.auth.getUser();
      linkedUserId = user?.id ?? null;
    } catch {
      linkedUserId = null;
    }

    if (!linkedUserId) {
      const { data: profileMatch } = await adminClient
        .from("profiles")
        .select("id")
        .ilike("email", input.client_email)
        .is("deleted_at", null)
        .maybeSingle();
      linkedUserId = profileMatch?.id ?? null;
    }

    // Atomic seat reservation via SECURITY DEFINER RPC
    const { data: reserved, error: rpcErr } = await adminClient.rpc("reserve_departure_seats", {
      p_departure_id: input.departure_id,
      p_seats: input.travelers_count,
    });

    if (rpcErr || !reserved) {
      return NextResponse.json(
        { error: "Los cupos acaban de agotarse. Intenta otra fecha." },
        { status: 409 },
      );
    }

    const unitPrice = Math.max(1000, Math.round(departure.price_override_cop ?? pkg.price));
    const totalCop = unitPrice * input.travelers_count;
    const depositCop = computeDepositCop(totalCop);

    let bookingCode: string | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const candidate = generateBookingCode();
      const { data: inserted, error: insertErr } = await adminClient
        .from("bookings")
        .insert({
          booking_code: candidate,
          package_id: departure.package_id,
          departure_id: departure.id,
          user_id: linkedUserId,
          client_name: input.client_name,
          client_email: input.client_email,
          client_phone: input.client_phone,
          client_document: input.client_document,
          travelers_count: input.travelers_count,
          travel_date: departure.departure_date,
          total_cop: totalCop,
          deposit_cop: depositCop,
          amount_paid_cop: 0,
          status: "pending_deposit",
        })
        .select("booking_code")
        .single();

      if (!insertErr && inserted) {
        bookingCode = inserted.booking_code;
        break;
      }

      if (insertErr?.code !== "23505") {
        break;
      }
    }

    if (!bookingCode) {
      // Roll back seats cleanly
      await adminClient
        .from("package_departures")
        .update({
          booked_seats: Math.max(0, departure.booked_seats),
          status: "open",
        })
        .eq("id", departure.id);

      return NextResponse.json({ error: "No se pudo generar la reserva." }, { status: 500 });
    }

    return NextResponse.json(
      {
        bookingCode,
        checkoutPath: `/${locale}/reservar/${bookingCode}`,
      },
      { status: 201 },
    );
  } catch (err) {
    logQueryError("api/bookings/direct", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
