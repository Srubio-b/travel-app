import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DestinationHero } from "@/components/destinations/DestinationHero";
import { PackageGallery } from "@/components/catalog/PackageGallery";
import { PackageCard } from "@/components/catalog/PackageCard";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { SchemaScript } from "@/components/shared/SchemaScript";
import { createPublicClient } from "@/lib/supabase/public";
import { getDestinationBySlug } from "@/lib/supabase/queries";
import { SITE_URL } from "@/lib/config/site";
import { ARRIVAL_HERO_IMAGES, FALLBACK_IMAGES } from "@/lib/config/images";
import { truncateWords } from "@/lib/utils/text";
import { routing } from "@/lib/i18n/routing";

export const revalidate = 300;

type DestinationPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

type DestinationSection = {
  heading: string;
  body: string;
};

function parseDestinationSections(raw: string | null): {
  overview: string | null;
  sections: DestinationSection[];
} {
  if (!raw) return { overview: null, sections: [] };

  const parts = raw.split(/\n*(?=##\s+)/);
  let overview: string | null = null;
  const sections: DestinationSection[] = [];

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith("## ")) {
      const firstNewline = trimmed.indexOf("\n");
      if (firstNewline === -1) continue;
      const heading = trimmed.slice(3, firstNewline).trim();
      const body = trimmed.slice(firstNewline + 1).trim();
      if (heading && body) {
        sections.push({ heading, body });
      }
    } else {
      overview = overview ? `${overview}\n\n${trimmed}` : trimmed;
    }
  }

  return { overview, sections };
}

export async function generateMetadata({ params }: DestinationPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const supabase = createPublicClient();
  const destination = await getDestinationBySlug(supabase, slug);

  if (!destination) return {};

  const url = `${SITE_URL}/${locale}/destinos/${slug}`;
  const title = destination.metaTitle || `${destination.name}, ${destination.country}`;
  const description =
    destination.metaDescription ||
    truncateWords(destination.description, 25) ||
    `${destination.name}, ${destination.country}`;
  const ogImage = destination.heroImageUrl ?? destination.imageUrl;

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, `${SITE_URL}/${l}/destinos/${slug}`]),
      ),
    },
    openGraph: {
      title,
      description,
      url,
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
  };
}

export default async function DestinationPage({ params }: DestinationPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const supabase = createPublicClient();
  const [t, tDestinations, tCatalog, tCommon, tNav, destination] = await Promise.all([
    getTranslations("destination"),
    getTranslations("destinations"),
    getTranslations("catalog"),
    getTranslations("common"),
    getTranslations("nav"),
    getDestinationBySlug(supabase, slug),
  ]);

  if (!destination) notFound();

  const regionLine = destination.region
    ? `${destination.region}, ${destination.country}`
    : destination.country;

  const arrivalImage =
    destination.heroImageUrl ??
    ARRIVAL_HERO_IMAGES[slug] ??
    destination.imageUrl ??
    FALLBACK_IMAGES.travel;

  const destinationSchema = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: destination.name,
    description: destination.description ?? regionLine,
    url: `${SITE_URL}/${locale}/destinos/${slug}`,
    image: arrivalImage,
    containedInPlace: {
      "@type": "Country",
      name: destination.country,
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
        name: tDestinations("title"),
        item: `${SITE_URL}/${locale}/destinos`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: destination.name,
        item: `${SITE_URL}/${locale}/destinos/${slug}`,
      },
    ],
  };

  const { overview, sections } = parseDestinationSections(destination.description);

  return (
    <PublicLayout transparentHeader transitionKey={slug}>
      <SchemaScript schema={destinationSchema} />
      <SchemaScript schema={breadcrumbSchema} />

      {/* ───── Full-bleed editorial arrival hero ───── */}
      <DestinationHero
        slug={destination.slug}
        name={destination.name}
        regionLine={regionLine}
        imageSrc={arrivalImage}
        imageAlt={destination.name}
        videoSrc={destination.videoUrl}
        backHref="/destinos"
        backLabel={tDestinations("backToDestinations")}
      />

      {/* ───── Cultural Discovery Content & Visual Gallery ───── */}
      <section className="container-page py-14 sm:py-20">
        {(overview || sections.length > 0) && (
          <div className="space-y-12">
            {overview && (
              <div className="max-w-3xl space-y-3">
                <h2 className="font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">
                  {t("aboutDestination")}
                </h2>
                <p className="prose-content text-base leading-relaxed text-fg/85 sm:text-lg">
                  {overview}
                </p>
              </div>
            )}

            {sections.length > 0 && (
              <div className="grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
                {sections.map((section) => (
                  <article key={section.heading} className="border-t border-border pt-6">
                    <h3 className="font-display text-lg font-semibold text-fg">
                      {section.heading}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-fg/85 sm:text-base">
                      {section.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Interactive visual showcase */}
        {destination.galleryImages.length >= 2 && (
          <div className="mt-14 space-y-5">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">
                {t("galleryTitle")}
              </h2>
              <p className="mt-1.5 text-sm text-muted sm:text-base">{t("gallerySubtitle")}</p>
            </div>
            <PackageGallery
              images={destination.galleryImages}
              title={destination.name}
              labels={{
                openGallery: t("openGallery"),
                closeGallery: t("closeGallery"),
                previousPhoto: t("previousPhoto"),
                nextPhoto: t("nextPhoto"),
                viewAllPhotos: t("viewAllPhotos", { count: destination.galleryImages.length }),
                morePhotos: t("morePhotos", {
                  count: Math.max(0, destination.galleryImages.length - 4),
                }),
              }}
            />
          </div>
        )}

        <div className="mt-14">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">
              {t("availablePackages")}
            </h2>
            {destination.packages.length > 0 && (
              <span className="text-sm font-medium text-muted">
                {tDestinations("packagesCount", { count: destination.packages.length })}
              </span>
            )}
          </div>

          {destination.packages.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-border bg-surface px-6 py-14 text-center">
              <p className="text-base text-muted">{t("noPackages")}</p>
              <div className="mt-6">
                <WhatsAppButton
                  variant="primary"
                  label={tCatalog("customTripCta")}
                  message={tCommon("whatsappDestinationInquiry", { destination: destination.name })}
                  tracking={{
                    source: "destination_detail",
                    locale,
                    destinationSlug: destination.slug,
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
              {destination.packages.map((pkg) => (
                <PackageCard key={pkg.slug} pkg={pkg} />
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
