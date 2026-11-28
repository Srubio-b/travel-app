import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { SITE_URL, buildWhatsAppUrl } from "@/lib/config/site";
import { formatCOP } from "@/lib/format/currency";
import { computePaymentSummary } from "@/lib/payments/calculations";
import { recordManualPayment, updateReserva } from "@/app/actions/admin/reservas";
import { ReservaFormFields } from "@/components/admin/reservas/ReservaFormFields";
import { ManualPaymentPanel } from "@/components/admin/reservas/ManualPaymentPanel";
import type { Booking, BookingStatus, Payment } from "@/types";

type Props = {
  params: Promise<{ locale: string; id: string }>;
};

export default async function EditarReservaPage({ params }: Props) {
  const { locale, id } = await params;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const [t, ft, mt] = await Promise.all([
    getTranslations("admin.reservas"),
    getTranslations("admin.reservas.form"),
    getTranslations("admin.reservas.manualPayment"),
  ]);

  const adminClient = createAdminClient();
  const [{ data: booking, error }, { data: packages }, { data: payments }] = await Promise.all([
    adminClient
      .from("bookings")
      .select("*")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle<Booking>(),
    adminClient
      .from("travel_packages")
      .select("id, title, price")
      .is("deleted_at", null)
      .order("title", { ascending: true }),
    adminClient
      .from("payments")
      .select("*")
      .eq("booking_id", id)
      .order("created_at", { ascending: false })
      .returns<Payment[]>(),
  ]);

  if (error || !booking) {
    notFound();
  }

  const pkgTitle =
    (packages ?? []).find((p) => p.id === booking.package_id)?.title ?? "Plan turístico";
  const paymentSummary = computePaymentSummary(booking);
  const checkoutUrl = `${SITE_URL}/${locale}/reservar/${booking.booking_code}`;
  const whatsappShareUrl = buildWhatsAppUrl(
    `Hola ${booking.client_name}, aquí tienes el enlace de tu reserva ${booking.booking_code} (${pkgTitle}). Saldo pendiente: ${formatCOP(paymentSummary.remainingCop)}. Enlace: ${checkoutUrl}`,
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
            {booking.booking_code}
          </p>
          <p className="mt-1 text-sm text-fg-muted">
            {formatCOP(booking.amount_paid_cop)} / {formatCOP(booking.total_cop)} · Saldo:{" "}
            <strong className="text-fg">{formatCOP(paymentSummary.remainingCop)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/${locale}/reservar/${booking.booking_code}`}
            target="_blank"
            className="rounded-lg border border-border bg-bg px-3.5 py-2 text-xs font-medium text-fg transition-colors hover:bg-surface-muted"
          >
            {checkoutUrl}
          </Link>
          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-success px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            {t("sendWhatsApp")}
          </a>
        </div>
      </div>

      <ReservaFormFields
        action={updateReserva}
        title={`${t("edit")} · ${booking.booking_code}`}
        backHref={`/${locale}/admin/reservas`}
        packages={packages ?? []}
        mode="edit"
        initialValues={{
          id: booking.id,
          booking_code: booking.booking_code,
          package_id: booking.package_id,
          client_name: booking.client_name,
          client_email: booking.client_email,
          client_phone: booking.client_phone,
          client_document: booking.client_document,
          travelers_count: booking.travelers_count,
          travel_date: booking.travel_date,
          total_cop: booking.total_cop,
          deposit_cop: booking.deposit_cop,
          status: booking.status as BookingStatus,
          internal_notes: booking.internal_notes,
        }}
        labels={{
          package: ft("package"),
          selectPackage: ft("selectPackage"),
          clientName: ft("clientName"),
          clientEmail: ft("clientEmail"),
          clientPhone: ft("clientPhone"),
          clientDocument: ft("clientDocument"),
          travelersCount: ft("travelersCount"),
          travelDate: ft("travelDate"),
          totalCop: ft("totalCop"),
          depositCop: ft("depositCop"),
          status: ft("status"),
          internalNotes: ft("internalNotes"),
          save: ft("saveChanges"),
          cancel: ft("cancel"),
          statusOptions: {
            pending_deposit: t("status.pending_deposit"),
            deposit_paid: t("status.deposit_paid"),
            paid_in_full: t("status.paid_in_full"),
            cancelled: t("status.cancelled"),
            refunded: t("status.refunded"),
          },
        }}
      />

      <ManualPaymentPanel
        bookingId={booking.id}
        suggestedAmountCop={paymentSummary.suggestedAmountCop}
        suggestedKind={paymentSummary.suggestedKind ?? "balance"}
        payments={(payments ?? []).map((p) => ({
          ...p,
          raw_webhook_payload: null,
        }))}
        action={recordManualPayment}
        labels={{
          title: mt("title"),
          subtitle: mt("subtitle"),
          provider: mt("provider"),
          providerTransfer: mt("providerTransfer"),
          providerCash: mt("providerCash"),
          kind: mt("kind"),
          kindDeposit: mt("kindDeposit"),
          kindBalance: mt("kindBalance"),
          kindFull: mt("kindFull"),
          amountCop: mt("amountCop"),
          reference: mt("reference"),
          submit: mt("submit"),
          submitting: mt("submitting"),
          success: mt("success"),
          historyTitle: mt("historyTitle"),
          historyEmpty: mt("historyEmpty"),
        }}
      />
    </div>
  );
}
