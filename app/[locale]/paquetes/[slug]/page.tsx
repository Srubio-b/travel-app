import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PackageGallery } from "@/components/catalog/PackageGallery";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { RevealOnScroll } from "@/components/shared/RevealOnScroll";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { MagneticButton } from "@/components/shared/MagneticButton";
import { ShareButton } from "@/components/shared/ShareButton";
import { SchemaScript } from "@/components/shared/SchemaScript";
import { DepartureBookingCard } from "@/components/booking/DepartureBookingCard";
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconChevronRight,
  IconClock,
  IconGlobe,
  IconMapPin,
  IconMessageCircle,
  IconPlane,
  IconShieldCheck,
  IconUsers,
  IconX,
} from "@/components/shared/Icons";
import { Link } from "@/lib/i18n/navigation";
import { createPublicClient } from "@/lib/supabase/public";
import { getPackageBySlug } from "@/lib/supabase/queries";
import { SITE_URL } from "@/lib/config/site";
import { PACKAGE_EXPERIENCE_TAGS } from "@/lib/config/tags";
import { formatCOP } from "@/lib/format/currency";
import { truncateWords } from "@/lib/utils/text";
import { routing } from "@/lib/i18n/routing";

export const revalidate = 300;

type PackageDetailPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

function formatValidityDate(dateStr: string, locale: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function parsePackagePoints(raw: string): string[] {
  return raw
    .split(/[\n;,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function generateMetadata({ params }: PackageDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const supabase = createPublicClient();
  const pkg = await getPackageBySlug(supabase, slug);

  if (!pkg) return {};

  const url = `${SITE_URL}/${locale}/paquetes/${slug}`;
  const title = pkg.metaTitle || pkg.title;
  const description = pkg.metaDescription || truncateWords(pkg.description, 25);
  const primaryImage = pkg.images.find((img) => img.isPrimary) ?? pkg.images[0];

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, `${SITE_URL}/${l}/paquetes/${slug}`]),
      ),
    },
    openGraph: {
      title,
      description,
      url,
      images: primaryImage ? [{ url: primaryImage.url }] : undefined,
    },
  };
}

export default async function PackageDetailPage({ params }: PackageDetailPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const supabase = createPublicClient();
  const [t, tCatalog, tNav, tCommon, tBooking, pkg] = await Promise.all([
    getTranslations("package"),
    getTranslations("catalog"),
    getTranslations("nav"),
    getTranslations("common"),
    getTranslations("booking"),
    getPackageBySlug(supabase, slug),
  ]);

  if (!pkg) notFound();

  const includeItems = pkg.whatIncludes ? parsePackagePoints(pkg.whatIncludes) : [];
  const excludeItems = pkg.whatExcludes ? parsePackagePoints(pkg.whatExcludes) : [];
  const whatsappMessage = tCommon("whatsappPackageInquiry", { title: pkg.title });
  const canonicalUrl = `${SITE_URL}/${locale}/paquetes/${slug}`;

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: pkg.title,
    description: pkg.description,
    image: pkg.images.map((img) => img.url),
    offers: {
      "@type": "Offer",
      price: pkg.price,
      priceCurrency: "COP",
      ...(pkg.validUntil ? { priceValidUntil: pkg.validUntil } : {}),
      availability: "https://schema.org/InStock",
      url: canonicalUrl,
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: tNav("home"),
        item: `${SITE_URL}/${locale}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: tNav("packages"),
        item: `${SITE_URL}/${locale}/paquetes`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: pkg.title,
        item: `${SITE_URL}/${locale}/paquetes/${slug}`,
      },
    ],
  };

  return (
    <PublicLayout hideFloatingWhatsApp transitionKey={slug}>
      <SchemaScript schema={productSchema} />
      <SchemaScript schema={breadcrumbSchema} />

      <PageEntrance>
        {/* ───── Breadcrumb & Gallery ───── */}
        <section className="container-page pt-6 sm:pt-10">
          <nav
            data-enter="kicker"
            aria-label="Breadcrumb"
            className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted sm:text-sm"
          >
            <Link
              href="/"
              transitionTypes={["nav-back"]}
              className="transition-colors hover:text-primary"
            >
              {tNav("home")}
            </Link>
            <IconChevronRight className="h-3.5 w-3.5 text-border" />
            <Link
              href="/paquetes"
              transitionTypes={["nav-back"]}
              className="transition-colors hover:text-primary"
            >
              {tNav("packages")}
            </Link>
            <IconChevronRight className="h-3.5 w-3.5 text-border" />
            <span className="truncate text-fg">{pkg.title}</span>
          </nav>

          <div data-enter="media-card">
            <PackageGallery
              images={pkg.images}
              title={pkg.title}
              sharedTransitionName={`pkg-hero-${pkg.slug}`}
              labels={{
                openGallery: t("openGallery"),
                closeGallery: t("closeGallery"),
                previousPhoto: t("previousPhoto"),
                nextPhoto: t("nextPhoto"),
                viewAllPhotos: t("viewAllPhotos", { count: pkg.images.length }),
                morePhotos: t("morePhotos", { count: Math.max(0, pkg.images.length - 4) }),
              }}
            />
          </div>
        </section>

        {/* ───── Main Details & Sticky Quote Sidebar ───── */}
        <section className="container-page pb-28 pt-10 sm:pt-12 lg:pb-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-10 lg:col-span-8">
              <header className="space-y-4">
                <div data-enter="kicker" className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      pkg.isNational
                        ? "bg-primary-subtle text-primary"
                        : "bg-accent-subtle text-accent-foreground"
                    }`}
                  >
                    {pkg.isNational ? tCatalog("badgeNational") : tCatalog("badgeInternational")}
                  </span>
                  {pkg.includesFlights && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary">
                      <IconPlane className="h-3.5 w-3.5" />
                      {tCatalog("flightsIncluded")}
                    </span>
                  )}
                  {pkg.tags
                    .filter((tag): tag is (typeof PACKAGE_EXPERIENCE_TAGS)[number] =>
                      (PACKAGE_EXPERIENCE_TAGS as readonly string[]).includes(tag),
                    )
                    .map((tag) => (
                      <Link
                        key={tag}
                        href={`/paquetes?tag=${tag}`}
                        transitionTypes={["nav-back"]}
                        className="rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-muted transition-colors hover:border-primary/50 hover:text-primary"
                      >
                        {tCatalog(`tags.${tag}`)}
                      </Link>
                    ))}
                  {pkg.destinations.map((d) => (
                    <Link
                      key={d.slug}
                      href={`/destinos/${d.slug}`}
                      transitionTypes={["nav-forward"]}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted transition-colors hover:border-primary/50 hover:text-primary"
                    >
                      <IconMapPin className="h-3 w-3 text-primary" />
                      <span>
                        {d.name}, {d.country}
                      </span>
                    </Link>
                  ))}
                </div>

                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    {pkg.destinations.length > 0 && (
                      <p
                        data-enter="kicker"
                        className="mb-1.5 font-serif text-lg italic text-primary"
                      >
                        {pkg.destinations.map((d) => `${d.name}, ${d.country}`).join(" · ")}
                      </p>
                    )}
                    <h1
                      data-enter="title"
                      className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-5xl"
                    >
                      {pkg.title}
                    </h1>
                  </div>
                  <div data-enter="item" className="shrink-0">
                    <ShareButton
                      title={pkg.title}
                      text={truncateWords(pkg.description, 20)}
                      url={canonicalUrl}
                      labels={{ share: t("share"), copied: t("copiedLink") }}
                    />
                  </div>
                </div>
              </header>

              {/* Quick facts grid */}
              <div data-enter="item" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                    <IconClock className="h-5 w-5" />
                  </span>
                  <div>
                    <span className="block text-xs font-medium text-muted">
                      {t("quickDuration")}
                    </span>
                    <span className="font-semibold text-fg">
                      {tCatalog("days", { count: pkg.durationDays })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                    <IconGlobe className="h-5 w-5" />
                  </span>
                  <div>
                    <span className="block text-xs font-medium text-muted">{t("quickScope")}</span>
                    <span className="font-semibold text-fg">
                      {pkg.isNational ? tCatalog("badgeNational") : tCatalog("badgeInternational")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                    <IconMessageCircle className="h-5 w-5" />
                  </span>
                  <div>
                    <span className="block text-xs font-medium text-muted">
                      {t("quickAdvisor")}
                    </span>
                    <span className="font-semibold text-fg">{t("advisorValue")}</span>
                  </div>
                </div>

                {pkg.departureCity && (
                  <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                      <IconPlane className="h-5 w-5" />
                    </span>
                    <div>
                      <span className="block text-xs font-medium text-muted">
                        {t("departureCity")}
                      </span>
                      <span className="font-semibold text-fg">{pkg.departureCity}</span>
                    </div>
                  </div>
                )}

                {pkg.seasonLabel && (
                  <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                      <IconCalendar className="h-5 w-5" />
                    </span>
                    <div>
                      <span className="block text-xs font-medium text-muted">
                        {t("seasonLabel")}
                      </span>
                      <span className="font-semibold text-fg">{pkg.seasonLabel}</span>
                    </div>
                  </div>
                )}

                {pkg.minTravelers > 1 && (
                  <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                      <IconUsers className="h-5 w-5" />
                    </span>
                    <div>
                      <span className="block text-xs font-medium text-muted">
                        {t("minTravelers")}
                      </span>
                      <span className="font-semibold text-fg">
                        {t("minTravelersValue", { count: pkg.minTravelers })}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Optional rate validity & transparency banner */}
              {(pkg.validFrom || pkg.validUntil || pkg.seasonLabel) && (
                <div className="rounded-2xl border border-primary/25 bg-primary-subtle/50 p-4 text-sm text-fg">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold text-primary">
                    <span>{t("validDates")}:</span>
                    {pkg.validFrom && (
                      <span>
                        {t("validFrom", { date: formatValidityDate(pkg.validFrom, locale) })}
                      </span>
                    )}
                    {pkg.validUntil && (
                      <span>
                        {t("validUntil", { date: formatValidityDate(pkg.validUntil, locale) })}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {t("pricingTransparencyNote")}
                  </p>
                </div>
              )}

              {/* Overview */}
              <div className="prose-content text-base leading-relaxed text-fg/85 sm:text-lg">
                <p>{pkg.description}</p>
              </div>

              {/* Optional Package Video Showcase */}
              {pkg.videoUrl && (
                <div className="overflow-hidden rounded-2xl border border-border bg-surface">
                  <video
                    src={pkg.videoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="aspect-video w-full bg-black object-cover"
                  />
                </div>
              )}

              {/* Includes & Excludes */}
              {(includeItems.length > 0 || excludeItems.length > 0) && (
                <RevealOnScroll className="grid gap-6 md:grid-cols-2">
                  {includeItems.length > 0 && (
                    <section className="rounded-2xl border border-border bg-surface p-6">
                      <h2 className="font-display text-lg font-semibold text-fg">
                        {t("includes")}
                      </h2>
                      <ul className="mt-4 space-y-3">
                        {includeItems.map((item) => (
                          <li key={item} className="flex items-start gap-3 text-sm text-fg/90">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-subtle text-success">
                              <IconCheck className="h-3.5 w-3.5" />
                            </span>
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {excludeItems.length > 0 && (
                    <section className="rounded-2xl border border-border bg-surface p-6">
                      <h2 className="font-display text-lg font-semibold text-fg">
                        {t("excludes")}
                      </h2>
                      <ul className="mt-4 space-y-3">
                        {excludeItems.map((item) => (
                          <li key={item} className="flex items-start gap-3 text-sm text-muted">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-muted">
                              <IconX className="h-3.5 w-3.5" />
                            </span>
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </RevealOnScroll>
              )}

              {/* Day-by-day Itinerary */}
              {pkg.itinerary.length > 0 && (
                <RevealOnScroll className="space-y-5">
                  <h2 className="font-display text-xl font-semibold text-fg">
                    {t("itineraryTitle")}
                  </h2>
                  <ol className="relative space-y-5 border-l-2 border-primary/25 pl-6">
                    {pkg.itinerary.map((step) => (
                      <li key={step.day} className="relative">
                        <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-primary bg-bg" />
                        <div className="rounded-2xl border border-border bg-surface p-5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                            {t("itineraryDay", { day: step.day })}
                          </span>
                          <h3 className="mt-1 font-display text-lg font-semibold text-fg">
                            {step.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-fg/80">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </RevealOnScroll>
              )}

              {/* Included Destinations */}
              {pkg.destinations.length > 0 && (
                <RevealOnScroll className="space-y-4">
                  <h2 className="font-display text-xl font-semibold text-fg">
                    {t("destinationsIncluded")}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {pkg.destinations.map((d) => (
                      <Link
                        key={d.slug}
                        href={`/destinos/${d.slug}`}
                        transitionTypes={["nav-forward"]}
                        className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-primary/50"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                            <IconMapPin className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="font-display font-semibold text-fg transition-colors group-hover:text-primary">
                              {d.name}
                            </p>
                            <p className="text-xs text-muted">{d.country}</p>
                          </div>
                        </div>
                        <IconArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </Link>
                    ))}
                  </div>
                </RevealOnScroll>
              )}
            </div>

            {/* Right conversion card (desktop) & fixed departures */}
            <aside data-enter="aside" className="space-y-6 lg:col-span-4">
              <div
                className={`hidden space-y-6 rounded-3xl border border-border bg-surface p-7 shadow-sm lg:block ${
                  pkg.departures.length === 0 ? "sticky top-24" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      pkg.isNational
                        ? "bg-primary-subtle text-primary"
                        : "bg-accent-subtle text-accent-foreground"
                    }`}
                  >
                    {pkg.isNational ? tCatalog("badgeNational") : tCatalog("badgeInternational")}
                  </span>
                  <span className="text-xs font-medium text-muted">
                    {tCatalog("days", { count: pkg.durationDays })}
                  </span>
                </div>

                <div className="border-b border-border pb-5">
                  <span className="text-xs font-medium text-muted">{tCatalog("fromPrice")}</span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <p className="font-display text-4xl font-bold tabular-nums text-fg">
                      {formatCOP(pkg.price)}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-muted">{t("perPerson")}</p>
                </div>

                <MagneticButton className="w-full">
                  <WhatsAppButton
                    message={whatsappMessage}
                    variant="primary"
                    fullWidth
                    tracking={{
                      source: "package_detail",
                      locale,
                      packageId: pkg.id,
                      packageSlug: pkg.slug,
                    }}
                  />
                </MagneticButton>

                <p className="text-xs leading-relaxed text-muted">{t("priceNote")}</p>

                <ul className="space-y-3 border-t border-border pt-5 text-xs text-fg/85">
                  <li className="flex items-start gap-2.5">
                    <IconMessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{t("directAdvisorNote")}</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <IconShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{t("noOnlinePaymentNote")}</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{t("customizableNote")}</span>
                  </li>
                </ul>
              </div>

              {pkg.departures.length > 0 ? (
                <DepartureBookingCard
                  basePriceCop={pkg.price}
                  departures={pkg.departures}
                  labels={{
                    directTitle: tBooking("directTitle"),
                    directSubtitle: tBooking("directSubtitle"),
                    selectDeparture: tBooking("selectDeparture"),
                    seatsLeft: tBooking("seatsLeft"),
                    soldOut: tBooking("soldOut"),
                    perPersonPrice: tBooking("perPersonPrice"),
                    travelersCountLabel: tBooking("travelersCountLabel"),
                    nameLabel: tBooking("nameLabel"),
                    emailLabel: tBooking("emailLabel"),
                    phoneLabel: tBooking("phoneLabel"),
                    documentLabel: tBooking("documentLabel"),
                    depositPreview: tBooking("depositPreview"),
                    reserveNowCta: tBooking("reserveNowCta"),
                    reserving: tBooking("reserving"),
                    directErrorGeneric: tBooking("directErrorGeneric"),
                  }}
                />
              ) : null}
            </aside>
          </div>
        </section>
      </PageEntrance>

      {/* Mobile sticky bottom conversion bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="block text-[11px] font-medium text-muted">
              {tCatalog("fromPrice")}
            </span>
            <p className="truncate font-display text-xl font-bold tabular-nums text-fg">
              {formatCOP(pkg.price)}
            </p>
          </div>
          <WhatsAppButton
            message={whatsappMessage}
            variant="compact"
            className="shrink-0"
            tracking={{
              source: "package_sticky_mobile",
              locale,
              packageId: pkg.id,
              packageSlug: pkg.slug,
            }}
          />
        </div>
      </div>
    </PublicLayout>
  );
}
