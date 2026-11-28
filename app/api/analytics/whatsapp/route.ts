import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { whatsappEventSchema } from "@/lib/validation/schemas";
import { logQueryError } from "@/lib/logger";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);

  if (recent.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, recent);
    return true;
  }

  recent.push(now);
  ipHits.set(ip, recent);

  if (ipHits.size > 500) {
    for (const [key, timestamps] of ipHits) {
      if (timestamps.every((ts) => now - ts >= RATE_WINDOW_MS)) {
        ipHits.delete(key);
      }
    }
  }

  return false;
}

export async function POST(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = whatsappEventSchema.safeParse(body);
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
