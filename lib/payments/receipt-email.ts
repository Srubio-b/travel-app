import "server-only";
import {
  AGENCY_EMAIL,
  AGENCY_NAME,
  AGENCY_PHONE_DISPLAY,
  AGENCY_RNT,
  SITE_URL,
} from "@/lib/config/site";
import { formatCOP } from "@/lib/format/currency";
import { logQueryError } from "@/lib/logger";
import { stripHeaderNewlines } from "@/lib/security/http";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface BookingReceiptEmailInput {
  to: string;
  clientName: string;
  bookingCode: string;
  packageTitle: string;
  paidNowCop: number;
  totalPaidCop: number;
  totalCop: number;
  remainingCop: number;
  providerReference: string;
  locale?: string;
}

export async function sendBookingReceiptEmail(
  input: BookingReceiptEmailInput,
): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.info(
      "[receipt-email] RESEND_API_KEY not configured; skipping email receipt for",
      input.bookingCode,
    );
    return { sent: false, reason: "not_configured" };
  }

  const fromAddress = process.env.RESEND_FROM_EMAIL?.trim() || `${AGENCY_NAME} <${AGENCY_EMAIL}>`;
  const isEn = input.locale === "en";
  const bookingUrl = `${SITE_URL}/${isEn ? "en" : "es"}/reservar/${encodeURIComponent(input.bookingCode)}`;

  const safeTo = stripHeaderNewlines(input.to);
  const subject = stripHeaderNewlines(
    isEn
      ? `Payment receipt · Booking ${input.bookingCode} (${AGENCY_NAME})`
      : `Comprobante de pago · Reserva ${input.bookingCode} (${AGENCY_NAME})`,
  );

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #161614; background: #fafaf7; border: 1px solid #e6e4de; border-radius: 12px;">
    <p style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #7a766d; margin: 0 0 8px;">${escapeHtml(AGENCY_NAME)} · ${escapeHtml(AGENCY_RNT)}</p>
    <h1 style="font-size: 22px; margin: 0 0 16px;">${isEn ? "We received your payment!" : "¡Recibimos tu pago!"}</h1>
    <p style="font-size: 15px; line-height: 1.5; margin: 0 0 20px;">
      ${isEn ? "Hello" : "Hola"} <strong>${escapeHtml(input.clientName)}</strong>,<br/>
      ${
        isEn
          ? "Here is the financial summary for your booking."
          : "Te compartimos el resumen actualizado de tu reserva."
      }
    </p>
    <table style="width: 100%; border-collapse: collapse; background: #ffffff; border: 1px solid #e6e4de; border-radius: 8px; margin-bottom: 20px;">
      <tr><td style="padding: 10px 14px; color: #7a766d; border-bottom: 1px solid #e6e4de;">${isEn ? "Booking code" : "Código"}</td><td style="padding: 10px 14px; font-weight: 700; text-align: right; border-bottom: 1px solid #e6e4de;">${escapeHtml(input.bookingCode)}</td></tr>
      <tr><td style="padding: 10px 14px; color: #7a766d; border-bottom: 1px solid #e6e4de;">${isEn ? "Package" : "Plan"}</td><td style="padding: 10px 14px; font-weight: 600; text-align: right; border-bottom: 1px solid #e6e4de;">${escapeHtml(input.packageTitle)}</td></tr>
      <tr><td style="padding: 10px 14px; color: #7a766d; border-bottom: 1px solid #e6e4de;">${isEn ? "Amount paid today" : "Pago registrado"}</td><td style="padding: 10px 14px; font-weight: 700; color: #059669; text-align: right; border-bottom: 1px solid #e6e4de;">${escapeHtml(formatCOP(input.paidNowCop))}</td></tr>
      <tr><td style="padding: 10px 14px; color: #7a766d; border-bottom: 1px solid #e6e4de;">${isEn ? "Total paid" : "Total abonado"}</td><td style="padding: 10px 14px; text-align: right; border-bottom: 1px solid #e6e4de;">${escapeHtml(formatCOP(input.totalPaidCop))} / ${escapeHtml(formatCOP(input.totalCop))}</td></tr>
      <tr><td style="padding: 10px 14px; color: #7a766d;">${isEn ? "Remaining balance" : "Saldo pendiente"}</td><td style="padding: 10px 14px; font-weight: 700; text-align: right;">${escapeHtml(formatCOP(input.remainingCop))}</td></tr>
    </table>
    <p style="font-size: 13px; color: #7a766d; margin: 0 0 20px;">${isEn ? "Reference" : "Referencia"}: <code>${escapeHtml(input.providerReference)}</code></p>
    <a href="${escapeHtml(bookingUrl)}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; font-weight: 600; padding: 12px 20px; border-radius: 8px;">${isEn ? "View booking status" : "Ver estado de mi reserva"}</a>
    <p style="font-size: 12px; color: #7a766d; margin-top: 24px;">WhatsApp: ${escapeHtml(AGENCY_PHONE_DISPLAY)} · ${escapeHtml(AGENCY_EMAIL)}</p>
  </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [safeTo],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      logQueryError("sendBookingReceiptEmail", new Error(`Resend HTTP ${res.status}: ${bodyText}`));
      return { sent: false, reason: `http_${res.status}` };
    }

    return { sent: true };
  } catch (err) {
    logQueryError("sendBookingReceiptEmail", err);
    return { sent: false, reason: "network_error" };
  }
}
