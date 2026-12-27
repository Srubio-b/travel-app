"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Link } from "@/lib/i18n/navigation";
import { EDITORIAL_PHOTOS } from "@/lib/config/editorial-photos";
import { PhotoCreditBadge } from "@/components/shared/PhotoCreditBadge";
import { TripSearchBar, type TripSearchBarLabels } from "@/components/home/TripSearchBar";

gsap.registerPlugin(useGSAP);

type EditorialHeroProps = {
  metaFacts?: string[];
  title: string;
  subtitle: string;
  destinations: { slug: string; name: string; country: string }[];
  searchLabels: TripSearchBarLabels;
  quickPicksLabel: string;
};

/**
 * Full-bleed 100svh travel hero backed by a high-resolution static editorial
 * photograph, single-sans display headline, real monospace agency metadata,
 * integrated trip finder, and quick-pick destination links.
 */
export function EditorialHero({
  metaFacts = [],
  title,
  subtitle,
  destinations,
  searchLabels,
  quickPicksLabel,
}: EditorialHeroProps) {
  const containerRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.from(
          "[data-hero-media]",
          {
            scale: 1.03,
            duration: 0.9,
            ease: "power2.out",
          },
          0,
        ).from(
          "[data-hero-enter]",
          {
            y: 18,
            opacity: 0,
            duration: 0.65,
            stagger: 0.06,
            clearProps: "transform",
          },
          0.05,
        );
      });
    },
    { scope: containerRef },
  );

  return (
    <section
      ref={containerRef}
      className="relative flex min-h-[96svh] items-end overflow-hidden bg-[#071619] sm:min-h-[100svh]"
    >
      {/* Static high-resolution editorial photograph */}
      <div data-hero-media className="pointer-events-none absolute inset-0 overflow-hidden">
        <Image
          src={EDITORIAL_PHOTOS.homeHero.url}
          alt=""
          fill
          priority
          quality={90}
          sizes="100vw"
          className="object-cover"
        />
      </div>

      {/* Multi-stop oceanic scrim for crisp text legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#061316]/90 via-[#061316]/45 to-[#061316]/45" />

      <PhotoCreditBadge
        author={EDITORIAL_PHOTOS.homeHero.author}
        source={EDITORIAL_PHOTOS.homeHero.source}
      />

      <div className="container-page relative z-10 pb-14 pt-32 sm:pb-20 sm:pt-40">
        <div className="max-w-4xl space-y-5">
          {metaFacts.length > 0 ? (
            <div
              data-hero-enter
              className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-[11px] tracking-tight text-white/75"
            >
              {metaFacts.map((fact) => (
                <span key={fact}>{fact}</span>
              ))}
            </div>
          ) : null}

          <h1
            data-hero-enter
            className="font-display text-[clamp(2.75rem,6.4vw,5.5rem)] font-bold leading-[1.02] tracking-[-0.03em] text-white text-balance"
          >
            {title}
          </h1>
          <p
            data-hero-enter
            className="max-w-2xl text-base leading-relaxed text-white/85 sm:text-xl"
          >
            {subtitle}
          </p>
        </div>

        <div data-hero-enter className="mt-8 sm:mt-10">
          <TripSearchBar destinations={destinations} labels={searchLabels} />
        </div>

        {destinations.length > 0 ? (
          <div
            data-hero-enter
            className="mt-6 flex flex-wrap items-center gap-2 text-xs text-white/80 sm:text-sm"
          >
            <span className="mr-1 font-medium text-white/75">{quickPicksLabel}</span>
            {destinations.slice(0, 4).map((dest) => (
              <Link
                key={dest.slug}
                href={`/destinos/${dest.slug}`}
                transitionTypes={["nav-forward"]}
                className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors duration-150 hover:border-white/50 hover:bg-white/20"
              >
                {dest.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
