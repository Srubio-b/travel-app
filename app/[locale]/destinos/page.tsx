import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EditorialPageHeader } from "@/components/shared/EditorialPageHeader";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { RevealOnScroll } from "@/components/shared/RevealOnScroll";
import { DestinationCatalogClient } from "@/components/destinations/DestinationCatalogClient";
import { MagneticButton } from "@/components/shared/MagneticButton";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { IconCompass } from "@/components/shared/Icons";
import { createPublicClient } from "@/lib/supabase/public";
import { listDestinations } from "@/lib/supabase/queries";
import { SITE_URL } from "@/lib/config/site";
import { EDITORIAL_PHOTOS } from "@/lib/config/editorial-photos";
import { routing } from "@/lib/i18n/routing";

export const revalidate = 300;

type DestinosPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: DestinosPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations("destinations");
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: {
      canonical: `${SITE_URL}/${locale}/destinos`,
      languages: Object.fromEntries(
        routing.locales.map((l: string) => [l, `${SITE_URL}/${l}/destinos`]),
      ),
    },
  };
}

export default async function DestinosPage({ params }: DestinosPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, tCatalog] = await Promise.all([
    getTranslations("destinations"),
    getTranslations("catalog"),
  ]);

  const supabase = createPublicClient();
  const destinations = await listDestinations(supabase);

  return (
    <PublicLayout transparentHeader transitionKey="destinos">
      <PageEntrance>
        <EditorialPageHeader
          standalone={false}
          eyebrow="Atlas · L&A Viajes"
          title={t("title")}
          subtitle={t("subtitle")}
          backgroundImageSrc={EDITORIAL_PHOTOS.destinationsHeader.url}
          photoCredit={{
            author: EDITORIAL_PHOTOS.destinationsHeader.author,
            source: EDITORIAL_PHOTOS.destinationsHeader.source,
          }}
        />

        <section className="container-page relative z-20 -mt-7 pb-20 sm:pb-24">
          {destinations.length === 0 ? (
            <div
              data-enter="item"
              className="mx-auto mt-12 flex max-w-lg flex-col items-center rounded-3xl border border-border bg-surface px-6 py-16 text-center shadow-md"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-subtle text-primary">
                <IconCompass className="h-7 w-7" />
              </span>
              <h2 className="mt-5 font-display text-xl font-semibold text-fg">{t("emptyTitle")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t("emptyBody")}</p>
              <div className="mt-6">
                <WhatsAppButton variant="primary" />
              </div>
            </div>
          ) : (
            <div data-enter="item">
              <DestinationCatalogClient
                destinations={destinations.map((dest) => ({
                  ...dest,
                  packagesLabel:
                    dest.packageCount > 0
                      ? t("packagesCount", { count: dest.packageCount })
                      : undefined,
                }))}
                labels={{
                  filterAll: t("filterAll", { count: destinations.length }),
                  filterNational: t("filterNational", {
                    count: destinations.filter((d) => d.isNational).length,
                  }),
                  filterInternational: t("filterInternational", {
                    count: destinations.filter((d) => !d.isNational).length,
                  }),
                  badgeNational: t("badgeNational"),
                  badgeInternational: t("badgeInternational"),
                  exploreDestination: t("exploreDestination"),
                  emptyFiltered: t("emptyFiltered"),
                }}
              />
            </div>
          )}

          {/* Custom destination callout */}
          <RevealOnScroll className="mt-16">
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#082026] via-[#0e363e] to-[#07181c] p-7 text-white shadow-lg sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-11">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(217,155,70,0.18),transparent_68%)]"
              />
              <div className="relative z-10 max-w-xl space-y-2">
                <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {t("customDestinationTitle")}
                </h2>
                <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                  {t("customDestinationBody")}
                </p>
              </div>
              <div className="relative z-10 mt-6 shrink-0 sm:mt-0">
                <MagneticButton>
                  <WhatsAppButton
                    variant="inverted"
                    label={tCatalog("customTripCta")}
                    className="shrink-0"
                  />
                </MagneticButton>
              </div>
            </div>
          </RevealOnScroll>
        </section>
      </PageEntrance>
    </PublicLayout>
  );
}
