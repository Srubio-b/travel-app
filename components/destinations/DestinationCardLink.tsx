"use client";

import { ViewTransition } from "react";
import Image from "next/image";
import { Link } from "@/lib/i18n/navigation";
import { FALLBACK_IMAGES } from "@/lib/config/images";
import { IconMapPin } from "@/components/shared/Icons";

type DestinationCardLinkProps = {
  href: string;
  transitionSlug?: string;
  name: string;
  regionLine: string;
  description: string | null;
  imageSrc: string | null;
  className?: string;
  featured?: boolean;
  exploreLabel?: string;
  scopeBadge?: string;
  packagesLabel?: string;
};

function getOverviewSnippet(raw: string | null): string | null {
  if (!raw) return null;
  const firstSection = raw.split(/\n+##\s+/)[0]?.trim();
  return firstSection || raw.replace(/^##\s+/gm, "").trim();
}

/**
 * Full-bleed destination card with 3D micro-tilt hover and native ViewTransition
 * photo morphing directly into the destination's full-bleed hero arrival view.
 */
export function DestinationCardLink({
  href,
  transitionSlug,
  name,
  regionLine,
  description,
  imageSrc,
  className = "",
  featured = false,
  exploreLabel,
  scopeBadge,
  packagesLabel,
}: DestinationCardLinkProps) {
  const snippet = getOverviewSnippet(description);

  const photoLayer = (
    <div className="absolute inset-0">
      <Image
        src={imageSrc ?? FALLBACK_IMAGES.card}
        alt={name}
        fill
        sizes={
          featured
            ? "(max-width: 768px) 100vw, 55vw"
            : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        }
        loading="lazy"
        className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-105"
      />
    </div>
  );

  return (
    <Link
      href={href}
      transitionTypes={["nav-forward"]}
      aria-label={exploreLabel ?? name}
      className={`group block h-full rounded-2xl ${className}`}
    >
      <article
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-surface-subtle shadow-sm transition-shadow duration-300 group-hover:shadow-lg ${
          featured ? "min-h-[380px] sm:min-h-[440px]" : "min-h-[340px] sm:min-h-[400px]"
        }`}
      >
        {transitionSlug ? (
          <ViewTransition name={`dest-hero-${transitionSlug}`} share="morph" default="none">
            {photoLayer}
          </ViewTransition>
        ) : (
          photoLayer
        )}

        {/* Oceanic bottom scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#061316]/90 via-[#061316]/25 to-black/20 transition-opacity duration-300 group-hover:opacity-95" />

        {/* Top region & scope chips */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-5 sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
            <IconMapPin className="h-3.5 w-3.5 text-amber-300" />
            <span>{regionLine}</span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {scopeBadge && (
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                {scopeBadge}
              </span>
            )}
            {packagesLabel && (
              <span className="rounded-full bg-primary/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                {packagesLabel}
              </span>
            )}
          </div>
        </div>

        {/* Bottom info */}
        <div className="relative z-10 p-5 sm:p-6">
          <h3
            className={`font-display font-bold leading-tight tracking-tight text-white ${
              featured ? "text-2xl sm:text-3xl" : "text-2xl"
            }`}
          >
            {name}
          </h3>
          {snippet && (
            <p className="mt-1.5 line-clamp-2 max-w-md text-sm leading-relaxed text-white/80">
              {snippet}
            </p>
          )}
        </div>
      </article>
    </Link>
  );
}
