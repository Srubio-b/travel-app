import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EditorialPageHeader } from "@/components/shared/EditorialPageHeader";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { PackageGrid } from "@/components/catalog/PackageGrid";
import { PackageFilter } from "@/components/catalog/PackageFilter";
import { createPublicClient } from "@/lib/supabase/public";
import { listDestinations, listPackages, type ListPackagesOptions } from "@/lib/supabase/queries";
import { SITE_URL } from "@/lib/config/site";
import { EDITORIAL_PHOTOS } from "@/lib/config/editorial-photos";
import { PACKAGE_EXPERIENCE_TAGS } from "@/lib/config/tags";
import { routing } from "@/lib/i18n/routing";

export const revalidate = 300;

type PaquetesPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    tipo?: string;
    destino?: string;
    q?: string;
    sort?: string;
    vuelos?: string;
    tag?: string;
  }>;
};

function toTipoFilter(value: string | undefined): ListPackagesOptions["tipo"] {
  if (value === "nacional" || value === "internacional") return value;
  return undefined;
}

export async function generateMetadata({ params }: PaquetesPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations("catalog");
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: {
      canonical: `${SITE_URL}/${locale}/paquetes`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `${SITE_URL}/${l}/paquetes`])),
    },
  };
}

export default async function PaquetesPage({ params, searchParams }: PaquetesPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [{ tipo, destino, q, sort, vuelos, tag }, t] = await Promise.all([
    searchParams,
    getTranslations("catalog"),
  ]);

  const supabase = createPublicClient();
  const [rawPackages, destinations] = await Promise.all([
    listPackages(supabase, { tipo: toTipoFilter(tipo) }),
    listDestinations(supabase),
  ]);

  const normalizedQ = q?.trim().toLowerCase() ?? "";
  const tagLabels = Object.fromEntries(
    PACKAGE_EXPERIENCE_TAGS.map((item) => [item, t(`tags.${item}`)]),
  );

  let packages = rawPackages.filter((pkg) => {
    if (destino && !pkg.destinations.some((d) => d.slug === destino)) {
      return false;
    }
    if (vuelos === "1" && !pkg.includesFlights) {
      return false;
    }
    if (tag && !pkg.tags.includes(tag)) {
      return false;
    }
    if (normalizedQ) {
      const inTitle = pkg.title.toLowerCase().includes(normalizedQ);
      const inDest = pkg.destinations.some(
        (d) =>
          d.name.toLowerCase().includes(normalizedQ) ||
          d.country.toLowerCase().includes(normalizedQ),
      );
      if (!inTitle && !inDest) return false;
    }
    return true;
  });

  if (sort === "price_asc") {
    packages = [...packages].sort((a, b) => a.price - b.price);
  } else if (sort === "price_desc") {
    packages = [...packages].sort((a, b) => b.price - a.price);
  } else if (sort === "duration_asc") {
    packages = [...packages].sort((a, b) => a.durationDays - b.durationDays);
  }

  return (
    <PublicLayout transparentHeader transitionKey="paquetes">
      <EditorialPageHeader
        eyebrow="L&A Viajes · Colección"
        title={t("title")}
        subtitle={t("subtitle")}
        backgroundImageSrc={EDITORIAL_PHOTOS.packagesHeader.url}
        photoCredit={{
          author: EDITORIAL_PHOTOS.packagesHeader.author,
          source: EDITORIAL_PHOTOS.packagesHeader.source,
        }}
        metaBadge={
          <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md">
            {t("resultsCount", { count: packages.length })}
          </span>
        }
      />

      <PageEntrance>
        <section className="container-page relative z-20 -mt-8 pb-20 sm:pb-24">
          <div
            data-enter="item"
            className="rounded-3xl border border-border/80 bg-surface/95 p-4 shadow-lg backdrop-blur-md sm:p-5"
          >
            <Suspense
              fallback={<div className="h-24 animate-pulse rounded-2xl bg-surface-subtle" />}
            >
              <PackageFilter
                destinations={destinations.map((d) => ({ slug: d.slug, name: d.name }))}
                labels={{
                  filterLabel: t("filterLabel"),
                  filterAll: t("filterAll"),
                  filterNational: t("filterNational"),
                  filterInternational: t("filterInternational"),
                  searchPlaceholder: t("searchPlaceholder"),
                  allDestinations: t("allDestinations"),
                  sortLabel: t("sortLabel"),
                  sortFeatured: t("sortFeatured"),
                  sortPriceAsc: t("sortPriceAsc"),
                  sortPriceDesc: t("sortPriceDesc"),
                  sortDurationAsc: t("sortDurationAsc"),
                  clearFilters: t("clearFilters"),
                  resultsCount: t("resultsCount", { count: packages.length }),
                  filterFlightsOnly: t("filterFlightsOnly"),
                  allTags: t("allTags"),
                  tagLabels,
                }}
              />
            </Suspense>
          </div>

          <div className="mt-10">
            <PackageGrid packages={packages} />
          </div>
        </section>
      </PageEntrance>
    </PublicLayout>
  );
}
