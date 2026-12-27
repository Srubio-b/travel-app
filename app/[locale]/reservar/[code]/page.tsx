import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getUserRole } from "@/lib/auth/utils";
import { formatCOP } from "@/lib/format/currency";
import { computePaymentSummary } from "@/lib/payments/calculations";
import { AGENCY_RNT, buildWhatsAppUrl } from "@/lib/config/site";
import { Link } from "@/lib/i18n/navigation";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { BookingCheckoutClient } from "@/components/booking/BookingCheckoutClient";
import type { BookingStatus } from "@/types";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string; code: string }>;
  searchParams: Promise<{ wompi?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, code } = await params;
  const t = await getTranslations({ locale, namespace: "booking" });

  return {
    title: code ? t("metaTitle", { code: code.toUpperCase() }) : t("metaTitleFallback"),
    robots: { index: false, follow: false },
  };
}

function maskClientName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Viajero";
  if (parts.length === 1) return parts[0]!;
  return `${parts[0]} ${parts[1]!.charAt(0).toUpperCase()}.`;
}

export default async function PublicBookingPage({ params, searchParams }: Props) {
  const { locale, code } = await params;
  const { wompi } = await searchParams;
  const normalizedCode = code.trim().toUpperCase();

  const t = await getTranslations("booking");
  const adminClient = createAdminClient();

  const { data: booking, error } = await adminClient
    .from("bookings")
    .select(
      "id, booking_code, user_id, package_id, client_name, travelers_count, travel_date, total_cop, deposit_cop, amount_paid_cop, status, travel_packages(title, slug, duration_days)",
    )
    .eq("booking_code", normalizedCode)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !booking) {
    notFound();
  }

  // Only show full legal client name to the authenticated booking owner or an admin
  let canViewFullName = false;
  try {
    const userClient = await createClient();
    const { user, role } = await getUserRole(userClient);
    canViewFullName = Boolean(user && (role === "admin" || user.id === booking.user_id));
  } catch {
    canViewFullName = false;
  }
  const displayClientName = canViewFullName
    ? booking.client_name
    : maskClientName(booking.client_name);

  // Only select non-sensitive payment summary fields
  const { data: payments } = await adminClient
    .from("payments")
    .select("id, provider, provider_reference, kind, amount_cop, status, paid_at, created_at")
    .eq("booking_id", booking.id)
    .order("created_at", { ascending: false });

  const pkgRelation = booking.travel_packages as
    | { title: string; slug: string; duration_days: number }
    | { title: string; slug: string; duration_days: number }[]
    | null;
  const pkgInfo = Array.isArray(pkgRelation) ? pkgRelation[0] : pkgRelation;

  const summary = computePaymentSummary(booking);
  const statusKey = booking.status as BookingStatus;

  const whatsappFallbackUrl = buildWhatsAppUrl(
    locale === "en"
      ? `Hi L&A Viajes, I want to manage my booking ${booking.booking_code} (${pkgInfo?.title ?? "Trip"}). Remaining balance: ${formatCOP(summary.remainingCop)}.`
      : `Hola L&A Viajes, quiero confirmar o pagar mi reserva ${booking.booking_code} (${pkgInfo?.title ?? "Viaje"}). Saldo pendiente: ${formatCOP(summary.remainingCop)}.`,
  );

  const kindLabel = (kind: string) => {
    if (kind === "deposit") return t("paymentKindDeposit");
    if (kind === "balance") return t("paymentKindBalance");
    return t("paymentKindFull");
  };

  const paymentStatusLabel = (status: string) => {
    if (status === "approved") return t("paymentApproved");
    if (status === "pending") return t("paymentPending");
    return t("paymentDeclined");
  };

  return (
    <PublicLayout transitionKey={`reservar-${booking.booking_code}`}>
      <PageEntrance>
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="mb-8 space-y-2">
            <p data-enter="kicker" className="font-mono text-xs text-muted">
              {t("headerEyebrow", { rnt: AGENCY_RNT })}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1
                data-enter="title"
                className="font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl"
              >
                {pkgInfo?.title ?? booking.booking_code}
              </h1>
              <span
                data-enter="item"
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  statusKey === "paid_in_full"
                    ? "bg-success-subtle text-success"
                    : statusKey === "deposit_paid"
                      ? "bg-primary-subtle text-primary"
                      : statusKey === "cancelled" || statusKey === "refunded"
                        ? "bg-destructive-subtle text-destructive"
                        : "bg-accent/15 text-accent"
                }`}
              >
                {t(`status.${statusKey}`)}
              </span>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            <div data-enter="item" className="space-y-6 lg:col-span-7">
              {/* Trip details */}
              <section className="rounded-2xl border border-border bg-surface p-6">
                <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted">{t("codeLabel")}</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-fg">
                      {booking.booking_code}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">{t("clientLabel")}</dt>
                    <dd className="mt-0.5 font-medium text-fg">{displayClientName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">{t("travelersLabel")}</dt>
                    <dd className="mt-0.5 font-medium text-fg">{booking.travelers_count}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">{t("travelDateLabel")}</dt>
                    <dd className="mt-0.5 font-medium text-fg">
                      {booking.travel_date ?? t("travelDateFlexible")}
                    </dd>
                  </div>
                </dl>
                {pkgInfo?.slug ? (
                  <div className="mt-5 border-t border-border pt-4">
                    <Link
                      href={`/paquetes/${pkgInfo.slug}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      {t("packageLabel")}: {pkgInfo.title}
                    </Link>
                  </div>
                ) : null}
              </section>

              {/* Payment history */}
              <section className="rounded-2xl border border-border bg-surface p-6">
                <h2 className="mb-4 font-display text-lg font-semibold text-fg">
                  {t("paymentsTitle")}
                </h2>
                {!payments || payments.length === 0 ? (
                  <p className="text-sm text-muted">{t("paymentsEmpty")}</p>
                ) : (
                  <div className="space-y-2.5">
                    {payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-bg px-4 py-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-fg">
                            {formatCOP(payment.amount_cop)}, {kindLabel(payment.kind)}
                          </p>
                          <p className="font-mono text-xs text-muted">
                            {payment.provider_reference}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            payment.status === "approved"
                              ? "bg-success-subtle text-success"
                              : payment.status === "pending"
                                ? "bg-accent/15 text-accent"
                                : "bg-destructive-subtle text-destructive"
                          }`}
                        >
                          {paymentStatusLabel(payment.status)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Financial summary + checkout CTA */}
            <aside data-enter="aside" className="lg:col-span-5">
              <div className="sticky top-24 space-y-6 rounded-2xl border border-border bg-surface p-6">
                <h2 className="font-display text-lg font-semibold text-fg">{t("summaryTitle")}</h2>

                <dl className="space-y-3 border-b border-border pb-5 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">{t("totalLabel")}</dt>
                    <dd className="font-semibold tabular-nums text-fg">
                      {formatCOP(summary.totalCop)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">{t("depositLabel")}</dt>
                    <dd className="font-medium tabular-nums text-fg">
                      {formatCOP(summary.depositCop)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">{t("paidLabel")}</dt>
                    <dd className="font-semibold tabular-nums text-success">
                      {formatCOP(summary.amountPaidCop)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between pt-2 text-base">
                    <dt className="font-semibold text-fg">{t("remainingLabel")}</dt>
                    <dd className="font-display text-xl font-bold tabular-nums text-fg">
                      {formatCOP(summary.remainingCop)}
                    </dd>
                  </div>
                </dl>

                {summary.isPaidInFull ? (
                  <div className="space-y-2 rounded-xl border border-success/30 bg-success-subtle p-4 text-sm">
                    <p className="font-semibold text-success">{t("paidFullBannerTitle")}</p>
                    <p className="text-xs leading-relaxed text-fg/80">{t("paidFullBannerBody")}</p>
                  </div>
                ) : summary.isCancelled ? (
                  <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive-subtle p-4 text-sm">
                    <p className="font-semibold text-destructive">{t("cancelledBannerTitle")}</p>
                    <p className="text-xs leading-relaxed text-fg/80">{t("cancelledBannerBody")}</p>
                    <a
                      href={whatsappFallbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center rounded-xl bg-success px-4 py-2.5 text-xs font-semibold text-white"
                    >
                      {t("confirmWhatsAppCta")}
                    </a>
                  </div>
                ) : (
                  <BookingCheckoutClient
                    bookingCode={booking.booking_code}
                    locale={locale}
                    totalCop={summary.totalCop}
                    depositCop={summary.depositCop}
                    amountPaidCop={summary.amountPaidCop}
                    remainingCop={summary.remainingCop}
                    canPayDeposit={summary.canPayDeposit}
                    canPayBalance={summary.canPayBalance}
                    canPayFull={summary.canPayFull}
                    depositAmountNowCop={summary.depositRemainingCop}
                    showCallbackNotice={wompi === "callback"}
                    whatsappFallbackMessageUrl={whatsappFallbackUrl}
                    labels={{
                      payDepositCta: t("payDepositCta"),
                      payBalanceCta: t("payBalanceCta"),
                      payFullCta: t("payFullCta"),
                      redirectingWompi: t("redirectingWompi"),
                      wompiSecureNote: t("wompiSecureNote"),
                      wompiPendingSetupTitle: t("wompiPendingSetupTitle"),
                      wompiPendingSetupBody: t("wompiPendingSetupBody"),
                      confirmWhatsAppCta: t("confirmWhatsAppCta"),
                      callbackSuccess: t("callbackSuccess"),
                      callbackRefresh: t("callbackRefresh"),
                    }}
                  />
                )}
              </div>
            </aside>
          </div>
        </div>
      </PageEntrance>
    </PublicLayout>
  );
}
