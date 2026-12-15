"use client";

import { ViewTransition, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Link } from "@/lib/i18n/navigation";
import { AmbientVideo } from "@/components/shared/AmbientVideo";
import { isUnsplashUrl, PhotoCreditBadge } from "@/components/shared/PhotoCreditBadge";
import { IconArrowLeft, IconMapPin } from "@/components/shared/Icons";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type DestinationHeroProps = {
  slug?: string;
  name: string;
  regionLine: string;
  imageSrc: string;
  imageAlt: string;
  videoSrc?: string | null;
  backHref?: string;
  backLabel?: string;
};

/**
 * Full-bleed destination hero designed to blend seamlessly under the transparent
 * floating header, with shared-element morph entry, calm scroll parallax, and editorial type.
 */
export function DestinationHero({
  slug,
  name,
  regionLine,
  imageSrc,
  imageAlt,
  videoSrc,
  backHref = "/destinos",
  backLabel,
}: DestinationHeroProps) {
  const scopeRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.from(
          "[data-dest-media]",
          {
            scale: 1.045,
            duration: 0.95,
            ease: "power2.out",
          },
          0,
        ).from(
          "[data-dest-enter]",
          {
            y: 24,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            clearProps: "transform",
          },
          0.08,
        );

        gsap.to("[data-dest-media]", {
          yPercent: 8,
          ease: "none",
          scrollTrigger: {
            trigger: scopeRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        gsap.to("[data-dest-foreground]", {
          yPercent: -5,
          ease: "none",
          scrollTrigger: {
            trigger: scopeRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      });
    },
    { scope: scopeRef },
  );

  const mediaBox = (
    <div
      data-dest-media
      className="pointer-events-none absolute -inset-4 overflow-hidden will-change-transform"
    >
      <Image
        src={imageSrc}
        alt={imageAlt}
        fill
        priority
        quality={90}
        sizes="100vw"
        className="object-cover"
      />
      {videoSrc && (
        <AmbientVideo src={videoSrc} className="absolute inset-0 h-full w-full object-cover" />
      )}
    </div>
  );

  return (
    <section
      ref={scopeRef}
      className="relative flex min-h-[76svh] flex-col justify-between overflow-hidden bg-[#071619] sm:min-h-[82svh]"
    >
      {slug ? (
        <ViewTransition name={`dest-hero-${slug}`} share="morph" default="none">
          {mediaBox}
        </ViewTransition>
      ) : (
        mediaBox
      )}

      {/* Multi-stop oceanic scrim for crisp header & title legibility */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061316]/94 via-[#061316]/35 to-[#061316]/50" />

      {/* Top back navigation pill clearing fixed floating header */}
      <div className="container-page relative z-10 pt-24 sm:pt-28">
        {backLabel && (
          <Link
            href={backHref}
            transitionTypes={["nav-back"]}
            data-dest-enter
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-white/50 hover:bg-black/50"
          >
            <IconArrowLeft className="h-3.5 w-3.5" />
            <span>{backLabel}</span>
          </Link>
        )}
      </div>

      <div
        data-dest-foreground
        className="container-page relative z-10 pb-16 pt-20 will-change-transform sm:pb-20"
      >
        <span
          data-dest-enter
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md"
        >
          <IconMapPin className="h-3.5 w-3.5 text-amber-300" />
          <span className="font-serif text-sm italic tracking-wide">{regionLine}</span>
        </span>
        <h1
          data-dest-enter
          className="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] font-bold leading-[1.03] tracking-[-0.025em] text-white"
        >
          {name}
        </h1>
      </div>

      {isUnsplashUrl(imageSrc) && <PhotoCreditBadge source="Unsplash" />}
    </section>
  );
}
