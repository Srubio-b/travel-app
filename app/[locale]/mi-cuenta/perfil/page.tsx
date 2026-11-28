import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ProfileForm } from "./profile-form";
import { Link } from "@/lib/i18n/navigation";
import { IconArrowRight, IconCalendar, IconCompass, IconStar } from "@/components/shared/Icons";
import { buildWhatsAppUrl, GOOGLE_REVIEWS_URL } from "@/lib/config/site";
import { formatCOP } from "@/lib/format/currency";
import type { BookingStatus } from "@/types";

type ClientBookingRow = {
  id: string;
  booking_code: string;
  travel_date: string | null;
  total_cop: number;
  deposit_cop: number;
  amount_paid_cop: number;
  status: BookingStatus;
  travel_packages: {
    title: string;
    slug: string;
  } | null;
};

type ClientTripRow = {
  id: string;
  trip_start: string;
  trip_end: string | null;
  status: string;
  notes: string | null;
  travel_packages: {
    title: string;
    slug: string;
    duration_days: number;
    is_national: boolean;
  } | null;
};

function formatTripDate(dateStr: string, locale: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export default async function PerfilPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/${locale}/auth/login`);

  const [
    { data: profile },
    { data: trips },
    { data: bookingsData, error: bookingsError },
    t,
    tCatalog,
    tBooking,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, phone, avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("client_trips")
      .select(
        `
        id, trip_start, trip_end, status, notes,
        travel_packages ( title, slug, duration_days, is_national )
      `,
      )
      .eq("client_id", user.id)
      .is("deleted_at", null)
      .order("trip_start", { ascending: false })
      .returns<ClientTripRow[]>(),
    supabase
      .from("bookings")
      .select(
        `
        id, booking_code, travel_date, total_cop, deposit_cop, amount_paid_cop, status,
        travel_packages ( title, slug )
      `,
      )
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .returns<ClientBookingRow[]>(),
    getTranslations("profile"),
    getTranslations("catalog"),
    getTranslations("booking"),
  ]);

  const bookingsMissing = bookingsError?.code === "42P01" || bookingsError?.code === "PGRST205";
  const bookingList = bookingsMissing ? [] : (bookingsData ?? []);

  const initialLetter = (profile?.full_name ?? user.email ?? "U").charAt(0).toUpperCase();
  const tripList = trips ?? [];

  const statusMeta: Record<string, { label: string; badgeClass: string }> = {
    upcoming: {
      label: t("tripStatusUpcoming"),
      badgeClass: "bg-primary-subtle text-primary",
    },
    completed: {
      label: t("tripStatusCompleted"),
      badgeClass: "bg-success-subtle text-success",
    },
    confirmed: {
      label: t("tripStatusConfirmed"),
      badgeClass: "bg-primary-subtle text-primary",
    },
    pending: {
      label: t("tripStatusPending"),
      badgeClass: "bg-accent-subtle text-accent-foreground",
    },
    cancelled: {
      label: t("tripStatusCancelled"),
      badgeClass: "bg-destructive-subtle text-destructive",
    },
  };

  return (
    <div className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Overview card */}
        <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-5 lg:self-start">
          <div className="flex items-center gap-4">
            {profile?.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={t("avatarAlt")}
                width={72}
                height={72}
                className="h-18 w-18 rounded-full object-cover ring-2 ring-border"
              />
            ) : (
              <span className="flex h-18 w-18 items-center justify-center rounded-full bg-primary-subtle font-display text-2xl font-bold text-primary">
                {initialLetter}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate font-display text-xl font-semibold text-fg">
                {profile?.full_name ?? t("title")}
              </h2>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
          </div>

          <dl className="mt-6 space-y-4 border-t border-border pt-5 text-sm">
            <div>
              <dt className="text-xs font-semibold text-muted">{t("emailLabel")}</dt>
              <dd className="mt-0.5 font-medium text-fg">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">{t("fullNameLabel")}</dt>
              <dd className="mt-0.5 font-medium text-fg">{profile?.full_name ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">{t("phoneLabel")}</dt>
              <dd className="mt-0.5 font-medium text-fg">{profile?.phone ?? "—"}</dd>
            </div>
          </dl>
        </section>

        {/* Edit form */}
        <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8 lg:col-span-7">
          <h2 className="mb-6 font-display text-xl font-semibold text-fg">{t("save")}</h2>
          <ProfileForm
            defaultName={profile?.full_name ?? ""}
            defaultPhone={profile?.phone ?? ""}
            avatarUrl={profile?.avatar_url ?? null}
          />
        </section>
      </div>

      {/* Historical Trip Recap */}
      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-fg">
            {t("tripsTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("tripsSubtitle")}</p>
        </div>

        {tripList.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-bg px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-subtle text-primary">
              <IconCompass className="h-6 w-6" />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold text-fg">
              {t("tripsEmptyTitle")}
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
              {t("tripsEmptyBody")}
            </p>
            <Link
              href="/paquetes"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
            >
              <span>{t("tripsExploreCta")}</span>
              <IconArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {tripList.map((trip) => {
              const badge = statusMeta[trip.status] ?? {
                label: trip.status,
                badgeClass: "bg-surface-subtle text-fg",
              };

              return (
                <article
                  key={trip.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-bg p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-semibold text-fg">
                        {trip.travel_packages ? (
                          <Link
                            href={`/paquetes/${trip.travel_packages.slug}`}
                            className="transition-colors hover:text-primary"
                          >
                            {trip.travel_packages.title}
                          </Link>
                        ) : (
                          t("tripsTitle")
                        )}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${badge.badgeClass}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-muted">
                      <IconCalendar className="h-3.5 w-3.5 text-primary" />
                      <span>
                        {formatTripDate(trip.trip_start, locale)}
                        {trip.trip_end ? ` – ${formatTripDate(trip.trip_end, locale)}` : ""}
                      </span>
                      {trip.travel_packages && (
                        <span>
                          · {tCatalog("days", { count: trip.travel_packages.duration_days })}
                        </span>
                      )}
                    </p>

                    {trip.notes && (
                      <p className="mt-3 text-sm leading-relaxed text-fg/80">{trip.notes}</p>
                    )}

                    {trip.status === "completed" && (
                      <div className="mt-4 border-t border-border/70 pt-3">
                        <a
                          href={
                            GOOGLE_REVIEWS_URL ||
                            buildWhatsAppUrl(
                              `¡Hola! Quiero contarles cómo me fue en mi viaje${
                                trip.travel_packages ? ` (${trip.travel_packages.title})` : ""
                              }.`,
                            )
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-primary-deep"
                        >
                          <IconStar className="h-3.5 w-3.5 text-accent" />
                          <span>
                            {GOOGLE_REVIEWS_URL
                              ? t("leaveGoogleReview")
                              : t("shareFeedbackWhatsApp")}
                          </span>
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {bookingList.length > 0 ? (
        <section className="rounded-2xl border border-border bg-surface p-6">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-fg">{t("bookingsTitle")}</h2>
            <p className="mt-1 text-sm text-muted">{t("bookingsSubtitle")}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {bookingList.map((booking) => (
              <article
                key={booking.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-bg p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs font-semibold text-primary">
                        {booking.booking_code}
                      </p>
                      <h3 className="mt-0.5 font-display text-lg font-semibold text-fg">
                        {booking.travel_packages?.title ?? t("bookingsTitle")}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary">
                      {tBooking(`status.${booking.status}`)}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-muted">
                    {t("paidOfTotal", {
                      paid: formatCOP(booking.amount_paid_cop),
                      total: formatCOP(booking.total_cop),
                    })}
                  </p>
                </div>

                <div className="mt-4 border-t border-border/70 pt-3">
                  <Link
                    href={`/reservar/${booking.booking_code}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>{t("viewBookingCta")}</span>
                    <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
