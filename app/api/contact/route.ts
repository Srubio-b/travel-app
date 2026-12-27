import { NextResponse, type NextRequest } from "next/server";
import { createIpRateLimiter } from "@/lib/security/rate-limit";
import { readJsonBodyWithLimit, stripHeaderNewlines, verifySameOrigin } from "@/lib/security/http";
import { contactInquirySchema } from "@/lib/validation/schemas";
import { createAdminClient } from "@/lib/supabase/admin";
import { AGENCY_EMAIL, AGENCY_NAME, buildWhatsAppUrl } from "@/lib/config/site";
import { logQueryError } from "@/lib/logger";

const limiter = createIpRateLimiter(60_000, 10);

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function channelLabel(channel: "whatsapp" | "phone" | "email", locale: "es" | "en"): string {
  if (channel === "phone") return locale === "en" ? "Phone call" : "Llamada telefónica";
  if (channel === "email") return locale === "en" ? "Email" : "Correo electrónico";
  return "WhatsApp";
}

async function sendOptionalEmailNotification(params: {
  name: string;
  phone: string;
  email?: string;
  preferredChannel: "whatsapp" | "phone" | "email";
  interest?: string;
  message: string;
  locale: "es" | "en";
}) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return;

  const fromAddress = process.env.RESEND_FROM_EMAIL?.trim() || `${AGENCY_NAME} <${AGENCY_EMAIL}>`;

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; color: #1f2933; max-width: 600px; margin: 0 auto; padding: 24px;">
      <h2 style="margin: 0 0 16px; color: #0c4d4d;">Nueva consulta desde Nosotros</h2>
      <p style="margin: 0 0 8px;"><strong>Nombre:</strong> ${escapeHtml(params.name)}</p>
      <p style="margin: 0 0 8px;"><strong>Teléfono / WhatsApp:</strong> ${escapeHtml(params.phone)}</p>
      ${params.email ? `<p style="margin: 0 0 8px;"><strong>Correo:</strong> ${escapeHtml(params.email)}</p>` : ""}
      <p style="margin: 0 0 8px;"><strong>Canal preferido:</strong> ${escapeHtml(channelLabel(params.preferredChannel, params.locale))}</p>
      ${params.interest ? `<p style="margin: 0 0 8px;"><strong>Interés / Destino:</strong> ${escapeHtml(params.interest)}</p>` : ""}
      <div style="margin-top: 16px; padding: 14px; border-radius: 10px; background: #f4f7f7; white-space: pre-wrap;">${escapeHtml(params.message)}</div>
    </div>
  `;

  const safeName = stripHeaderNewlines(params.name);
  const safeEmail = params.email ? stripHeaderNewlines(params.email) : undefined;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [AGENCY_EMAIL],
        ...(safeEmail ? { reply_to: safeEmail } : {}),
        subject: `Nueva consulta web: ${safeName}`,
        html,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      logQueryError("api/contact/resend", { status: response.status, errorText });
    }
  } catch (err) {
    logQueryError("api/contact/resend", err);
  }
}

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

  const bodyResult = await readJsonBodyWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = contactInquirySchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid contact inquiry", fields: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { name, phone, email, preferredChannel, interest, message, locale, website } = parsed.data;

  // Honeypot trap: silently accept bots without sending alerts
  if (website && website.length > 0) {
    return NextResponse.json({ ok: true });
  }

  const whatsappLines =
    locale === "en"
      ? [
          `Hi L&A Viajes y Aventuras, I'm ${name} and I'd like to be contacted.`,
          `Preferred channel: ${channelLabel(preferredChannel, locale)}`,
          `Phone: ${phone}`,
          ...(email ? [`Email: ${email}`] : []),
          ...(interest ? [`Interest: ${interest}`] : []),
          `Message: ${message}`,
        ]
      : [
          `Hola L&A Viajes y Aventuras, soy ${name} y me gustaría que me contacten.`,
          `Canal preferido: ${channelLabel(preferredChannel, locale)}`,
          `Teléfono: ${phone}`,
          ...(email ? [`Correo: ${email}`] : []),
          ...(interest ? [`Destino o interés: ${interest}`] : []),
          `Mensaje: ${message}`,
        ];

  const whatsappUrl = buildWhatsAppUrl(whatsappLines.join("\n"));

  // Record a privacy-safe aggregate lead event without storing PII
  try {
    const adminClient = createAdminClient();
    const { error } = await adminClient.from("whatsapp_events").insert({
      event_type: "whatsapp_click",
      source: "contact_form",
      locale,
      page_path: `/${locale}/nosotros`,
    });
    if (error) {
      logQueryError("api/contact/event", error);
    }
  } catch (err) {
    logQueryError("api/contact/event", err);
  }

  await sendOptionalEmailNotification({
    name,
    phone,
    email: email || undefined,
    preferredChannel,
    interest: interest || undefined,
    message,
    locale,
  });

  return NextResponse.json({ ok: true, whatsappUrl });
}
