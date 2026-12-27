"use client";

import { ViewTransition, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Link } from "@/lib/i18n/navigation";
import { formatCOP } from "@/lib/format/currency";
import { FALLBACK_IMAGES } from "@/lib/config/images";
import { MagneticButton } from "@/components/shared/MagneticButton";
import { isUnsplashUrl, PhotoCreditBadge } from "@/components/shared/PhotoCreditBadge";
import { IconClock, IconMapPin, IconPlane } from "@/components/shared/Icons";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export interface StackRetreatPackage {
  id: string;
  slug: string;
  title: string;
  price: number;
  durationLabel: string;
  isNational: boolean;
  includesFlights: boolean;
  primaryImage: { url: string; altText: string | null } | null;
  destinations: { slug: string; name: string; country: string }[];
}

export interface RetreatStackShowcaseProps {
  packages: StackRetreatPackage[];
  labels: {
    featuredLabel: string;
    badgeNational: string;
    badgeInternational: string;
    flightsIncluded: string;
    fromPrice: string;
    explorePlan: string;
  };
}

/**
 * Editorial featured packages showcase with wide split cards, sticky stacking
 * depth on desktop, subtle GPU photo parallax, and shared-element morphs.
 */
export function RetreatStackShowcase({ packages, labels }: RetreatStackShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const cards = gsap.utils.toArray<HTMLElement>("[data-stack-card]");
        cards.forEach((card, index) => {
          const nextCard = cards[index + 1];
          if (nextCard) {
            gsap.to(card, {
              scale: 0.94,
              opacity: 0.6,
              ease: "none",
              scrollTrigger: {
                trigger: nextCard,
                start: "top 85%",
                end: "top 20%",
                scrub: true,
              },
            });
          }

          const photo = card.querySelector<HTMLElement>("[data-stack-photo]");
          if (photo) {
            gsap.fromTo(
              photo,
              { yPercent: -5 },
              {
                yPercent: 5,
                ease: "none",
                scrollTrigger: {
                  trigger: card,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              },
            );
          }
        });
      });
    },
    { scope: containerRef, dependencies: [packages.length] },
  );

  if (packages.length === 0) return null;

  return (
    <div ref={containerRef} className="mt-12 space-y-8 lg:space-y-12">
      {packages.map((pkg, idx) => (
        <article
          key={pkg.id}
          data-stack-card
          style={{ top: `calc(5.25rem + ${idx * 1.15}rem)` }}
          className="overflow-hidden rounded-[28px] border border-border bg-surface shadow-sm transition-shadow duration-300 will-change-transform hover:shadow-lg lg:sticky"
        >
          <div className="grid lg:grid-cols-12">
            <Link
              href={`/paquetes/${pkg.slug}`}
              transitionTypes={["nav-forward"]}
              className="group relative block aspect-[16/10] overflow-hidden bg-surface-subtle lg:col-span-7 lg:aspect-auto lg:min-h-[450px]"
            >
              <ViewTransition name={`pkg-hero-${pkg.slug}`} share="morph" default="none">
                <div
                  data-stack-photo
                  className="absolute inset-x-0 -inset-y-6 will-change-transform"
                >
                  <Image
                    src={pkg.primaryImage?.url ?? FALLBACK_IMAGES.card}
                    alt={pkg.primaryImage?.altText ?? pkg.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    loading={idx === 0 ? "eager" : "lazy"}
                    className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-105"
                  />
                </div>
              </ViewTransition>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#061316]/65 via-transparent to-black/20" />

              {/* Top tags */}
              <div className="pointer-events-none absolute left-5 right-5 top-5 flex flex-wrap items-center gap-2">
                {idx === 0 ? (
                  <span className="rounded-full bg-accent px-3.5 py-1 text-xs font-semibold text-white shadow-xs">
                    {labels.featuredLabel}
                  </span>
                ) : null}
                <span className="rounded-full bg-black/50 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
                  {pkg.isNational ? labels.badgeNational : labels.badgeInternational}
                </span>
              </div>

              {isUnsplashUrl(pkg.primaryImage?.url) && (
                <PhotoCreditBadge source="Unsplash" className="!bottom-3.5 !right-3.5" />
              )}
            </Link>

            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5 lg:p-11">
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <IconClock className="h-4 w-4 text-primary" />
                    {pkg.durationLabel}
                  </span>
                  {pkg.includesFlights ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      <IconPlane className="h-3 w-3" />
                      {labels.flightsIncluded}
                    </span>
                  ) : null}
                </div>

                <h3 className="mt-4 font-display text-2xl font-bold leading-snug tracking-tight text-fg sm:text-3xl lg:text-[2rem]">
                  <Link
                    href={`/paquetes/${pkg.slug}`}
                    transitionTypes={["nav-forward"]}
                    className="transition-colors hover:text-primary"
                  >
                    {pkg.title}
                  </Link>
                </h3>

                {pkg.destinations.length > 0 ? (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {pkg.destinations.map((dest) => (
                      <Link
                        key={dest.slug}
                        href={`/destinos/${dest.slug}`}
                        transitionTypes={["nav-forward"]}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-fg transition-colors hover:border-primary/50 hover:text-primary"
                      >
                        <IconMapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>
                          {dest.name}, {dest.country}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-6">
                <div>
                  <span className="block text-xs font-medium text-muted">{labels.fromPrice}</span>
                  <p className="font-display text-3xl font-bold tabular-nums text-fg">
                    {formatCOP(pkg.price)}
                  </p>
                </div>

                <MagneticButton>
                  <Link
                    href={`/paquetes/${pkg.slug}`}
                    transitionTypes={["nav-forward"]}
                    className="inline-flex items-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-deep"
                  >
                    {labels.explorePlan}
                  </Link>
                </MagneticButton>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
