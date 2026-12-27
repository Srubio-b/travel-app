import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createIpRateLimiter } from "@/lib/security/rate-limit";
import { readJsonBodyWithLimit, verifySameOrigin } from "@/lib/security/http";
import { whatsappEventSchema } from "@/lib/validation/schemas";
import { logQueryError } from "@/lib/logger";

const limiter = createIpRateLimiter(60_000, 30);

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

  const parsed = whatsappEventSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid event payload" }, { status: 400 });
  }

  const input = parsed.data;

  try {
    const adminClient = createAdminClient();
    const { error } = await adminClient.from("whatsapp_events").insert({
      event_type: "whatsapp_click",
      source: input.source,
      locale: input.locale,
      package_id: input.package_id ?? null,
      package_slug: input.package_slug ?? null,
      destination_slug: input.destination_slug ?? null,
      page_path: input.page_path ?? null,
    });

    if (error) {
      logQueryError("api/analytics/whatsapp", error);
      return new NextResponse(null, { status: 202 });
    }

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    logQueryError("api/analytics/whatsapp", err);
    return new NextResponse(null, { status: 202 });
  }
}
