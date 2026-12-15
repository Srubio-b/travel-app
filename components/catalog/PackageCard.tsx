import { ViewTransition } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import { formatCOP } from "@/lib/format/currency";
import type { PackageCardData } from "@/lib/supabase/queries";
import { FALLBACK_IMAGES } from "@/lib/config/images";
import { PACKAGE_EXPERIENCE_TAGS } from "@/lib/config/tags";
import { isUnsplashUrl, PhotoCreditBadge } from "@/components/shared/PhotoCreditBadge";
import { TiltCard } from "@/components/shared/TiltCard";
import { IconArrowRight, IconClock, IconMapPin, IconPlane } from "@/components/shared/Icons";

type PackageCardProps = {
  pkg: Pick<
    PackageCardData,
    "slug" | "title" | "price" | "durationDays" | "isNational" | "primaryImage"
  > & {
    id?: string;
    includesFlights?: boolean;
    tags?: string[];
    destinations?: PackageCardData["destinations"];
  };
  enableSharedTransition?: boolean;
};

export async function PackageCard({ pkg, enableSharedTransition = true }: PackageCardProps) {
  const t = await getTranslations("catalog");
  const destinationNames = pkg.destinations?.map((d) => d.name).join(" · ");
  const visibleTags = (pkg.tags ?? [])
    .filter((tag): tag is (typeof PACKAGE_EXPERIENCE_TAGS)[number] =>
      (PACKAGE_EXPERIENCE_TAGS as readonly string[]).includes(tag),
    )
    .slice(0, 2);

  const photoLayer = (
    <div className="absolute inset-0">
      <Image
        src={pkg.primaryImage?.url ?? FALLBACK_IMAGES.card}
        alt={pkg.primaryImage?.altText ?? pkg.title}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        loading="lazy"
        className="object-cover transition-transform duration-500 ease-out-expo group-hover:scale-105"
      />
    </div>
  );

  return (
    <TiltCard className="h-full rounded-2xl">
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-all duration-300 hover:border-primary/45 hover:shadow-xl">
        <Link
          href={`/paquetes/${pkg.slug}`}
          transitionTypes={["nav-forward"]}
          className="relative block aspect-[16/11] overflow-hidden bg-surface-subtle"
        >
          {enableSharedTransition ? (
            <ViewTransition name={`pkg-hero-${pkg.slug}`} share="morph" default="none">
              {photoLayer}
            </ViewTransition>
          ) : (
            photoLayer
          )}

          {/* Overlay badges */}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-sm ${
                pkg.isNational
                  ? "bg-surface/90 text-primary"
                  : "bg-accent-subtle/95 text-accent-foreground"
              }`}
            >
              {pkg.isNational ? t("badgeNational") : t("badgeInternational")}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
              <IconClock className="h-3.5 w-3.5" />
              {t("days", { count: pkg.durationDays })}
            </span>
          </div>

          {isUnsplashUrl(pkg.primaryImage?.url) && (
            <PhotoCreditBadge source="Unsplash" className="!bottom-2.5 !right-2.5 text-[9.5px]" />
          )}
        </Link>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          {destinationNames && (
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted">
              <IconMapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">{destinationNames}</span>
            </p>
          )}

          <h3 className="font-display text-xl font-semibold leading-snug tracking-tight text-fg">
            <Link
              href={`/paquetes/${pkg.slug}`}
              transitionTypes={["nav-forward"]}
              className="transition-colors duration-150 group-hover:text-primary"
            >
              {pkg.title}
            </Link>
          </h3>

          {(pkg.includesFlights || visibleTags.length > 0) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {pkg.includesFlights && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  <IconPlane className="h-3 w-3" />
                  {t("flightsIncluded")}
                </span>
              )}
              {visibleTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-[11px] font-medium text-muted"
                >
                  {t(`tags.${tag}`)}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto flex items-end justify-between gap-4 border-t border-border/70 pt-5">
            <div>
              <span className="block text-xs font-medium text-muted">{t("fromPrice")}</span>
              <p className="font-display text-xl font-bold tabular-nums text-fg">
                {formatCOP(pkg.price)}
              </p>
            </div>
            <Link
              href={`/paquetes/${pkg.slug}`}
              transitionTypes={["nav-forward"]}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary-subtle px-3.5 py-2 text-xs font-semibold text-primary transition-colors duration-150 group-hover:bg-primary group-hover:text-primary-foreground"
            >
              <span>{t("viewDetails")}</span>
              <IconArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </article>
    </TiltCard>
  );
}
