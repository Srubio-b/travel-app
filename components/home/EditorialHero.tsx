"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Link } from "@/lib/i18n/navigation";
import { EDITORIAL_PHOTOS } from "@/lib/config/editorial-photos";
import { PhotoCreditBadge } from "@/components/shared/PhotoCreditBadge";
import { TripSearchBar, type TripSearchBarLabels } from "@/components/home/TripSearchBar";
import { IconArrowRight, IconChevronDown } from "@/components/shared/Icons";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type EditorialHeroProps = {
  eyebrow?: string;
  title: string;
  accentWord?: string;
  subtitle: string;
  scrollCueLabel?: string;
  destinations: { slug: string; name: string; country: string }[];
  searchLabels: TripSearchBarLabels;
  quickPicksLabel: string;
};

function renderEditorialHeadline(title: string, accentWord?: string) {
  if (!accentWord) return title;
  const idx = title.toLowerCase().indexOf(accentWord.toLowerCase());
  if (idx === -1) return title;

  const before = title.slice(0, idx);
  const match = title.slice(idx, idx + accentWord.length);
  const after = title.slice(idx + accentWord.length);

  return (
    <>
      {before}
      <span className="font-serif font-normal italic tracking-normal text-amber-200/95">
        {match}
      </span>
      {after}
    </>
  );
}

/**
 * Full-bleed 100svh cinematic travel hero backed by an ultra-sharp static
 * editorial photograph with GPU scroll parallax, mixed Serif/Sans display
 * headline, integrated trip finder, and quick-pick destination pills.
 */
export function EditorialHero({
  eyebrow,
  title,
  accentWord,
  subtitle,
  scrollCueLabel,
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
            scale: 1.04,
            duration: 1,
            ease: "power2.out",
          },
          0,
        ).from(
          "[data-hero-enter]",
          {
            y: 24,
            opacity: 0,
            duration: 0.72,
            stagger: 0.075,
            clearProps: "transform",
          },
          0.06,
        );

        gsap.to("[data-hero-media]", {
          yPercent: 8,
          ease: "none",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        gsap.to("[data-hero-foreground]", {
          yPercent: -5,
          ease: "none",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      });
    },
    { scope: containerRef },
  );

  return (
    <section
      ref={containerRef}
      className="relative flex min-h-[96svh] items-end overflow-hidden bg-[#071619] sm:min-h-[100svh]"
    >
      {/* Parallax high-resolution static editorial photograph */}
      <div
        data-hero-media
        className="pointer-events-none absolute -inset-4 overflow-hidden will-change-transform"
      >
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
      <div className="absolute inset-0 bg-gradient-to-t from-[#061316]/90 via-[#061316]/40 to-[#061316]/40" />

      <PhotoCreditBadge
        author={EDITORIAL_PHOTOS.homeHero.author}
        source={EDITORIAL_PHOTOS.homeHero.source}
      />

      <div
        data-hero-foreground
        className="container-page relative z-10 pb-14 pt-32 will-change-transform sm:pb-20 sm:pt-40"
      >
        <div className="max-w-4xl space-y-5">
          {eyebrow ? (
            <p
              data-hero-enter
              className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-white/90 backdrop-blur-md"
            >
              <span>{eyebrow}</span>
            </p>
          ) : null}

          <h1
            data-hero-enter
            className="font-display text-[clamp(2.65rem,6vw,5.25rem)] font-bold leading-[1.03] tracking-[-0.025em] text-white text-balance"
          >
            {renderEditorialHeadline(title, accentWord)}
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

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          {destinations.length > 0 ? (
            <div
              data-hero-enter
              className="flex flex-wrap items-center gap-2 text-xs text-white/80 sm:text-sm"
            >
              <span className="mr-1 font-medium text-white/75">{quickPicksLabel}</span>
              {destinations.slice(0, 4).map((dest) => (
                <Link
                  key={dest.slug}
                  href={`/destinos/${dest.slug}`}
                  transitionTypes={["nav-forward"]}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors duration-150 hover:border-white/50 hover:bg-white/20"
                >
                  <span>{dest.name}</span>
                  <IconArrowRight className="h-3 w-3 opacity-80" />
                </Link>
              ))}
            </div>
          ) : (
            <span />
          )}

          {scrollCueLabel ? (
            <div
              data-hero-enter
              className="hidden items-center gap-2 text-xs font-medium tracking-wide text-white/70 lg:inline-flex"
            >
              <span>{scrollCueLabel}</span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-white/10">
                <IconChevronDown className="h-3.5 w-3.5 animate-bounce" />
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
