"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type PageEntranceProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Editorial GSAP entrance choreography for public pages and landings.
 * Annotate descendant elements with `data-enter` roles:
 * - `media`      : full-bleed background photo settling from subtle zoom
 * - `media-card` : focal image/gallery card rising gently into place
 * - `kicker`     : eyebrow, breadcrumb, or status pill
 * - `title`      : primary H1 headline
 * - `subtitle`   : lead paragraph / excerpt
 * - `line`       : horizontal divider drawing from left to right
 * - `item`       : staggered cards, filter bars, quick facts, or CTAs
 * - `aside`      : secondary / sidebar column (booking card, summary)
 *
 * Uses `gsap.from` inside `prefers-reduced-motion: no-preference` so SSR HTML
 * remains immediately visible for SEO, LCP, and reduced-motion users.
 */
export function PageEntrance({ children, className }: PageEntranceProps) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const scope = scopeRef.current;
      if (!scope) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          defaults: { ease: "power3.out", overwrite: "auto" },
        });

        const media = scope.querySelectorAll<HTMLElement>('[data-enter="media"]');
        const mediaCards = scope.querySelectorAll<HTMLElement>('[data-enter="media-card"]');
        const kickers = scope.querySelectorAll<HTMLElement>('[data-enter="kicker"]');
        const titles = scope.querySelectorAll<HTMLElement>('[data-enter="title"]');
        const subtitles = scope.querySelectorAll<HTMLElement>('[data-enter="subtitle"]');
        const lines = scope.querySelectorAll<HTMLElement>('[data-enter="line"]');
        const items = scope.querySelectorAll<HTMLElement>('[data-enter="item"]');
        const asides = scope.querySelectorAll<HTMLElement>('[data-enter="aside"]');

        if (media.length > 0) {
          tl.from(
            media,
            {
              scale: 1.05,
              opacity: 0.75,
              duration: 0.95,
              ease: "power2.out",
              clearProps: "transform",
            },
            0,
          );
        }

        if (kickers.length > 0) {
          tl.from(
            kickers,
            {
              y: -10,
              opacity: 0,
              duration: 0.5,
              ease: "power2.out",
              stagger: 0.05,
              clearProps: "transform",
            },
            0.04,
          );
        }

        if (titles.length > 0) {
          tl.from(
            titles,
            {
              y: 28,
              opacity: 0,
              duration: 0.72,
              stagger: 0.06,
              clearProps: "transform",
            },
            0.08,
          );
        }

        if (subtitles.length > 0) {
          tl.from(
            subtitles,
            {
              y: 20,
              opacity: 0,
              duration: 0.64,
              stagger: 0.05,
              clearProps: "transform",
            },
            0.15,
          );
        }

        if (mediaCards.length > 0) {
          tl.from(
            mediaCards,
            {
              y: 22,
              scale: 0.985,
              opacity: 0,
              duration: 0.75,
              stagger: 0.07,
              clearProps: "transform",
            },
            0.12,
          );
        }

        if (lines.length > 0) {
          tl.from(
            lines,
            {
              scaleX: 0,
              transformOrigin: "left center",
              duration: 0.68,
              clearProps: "transform",
            },
            0.18,
          );
        }

        if (items.length > 0) {
          tl.from(
            items,
            {
              y: 20,
              opacity: 0,
              duration: 0.62,
              stagger: 0.06,
              clearProps: "transform",
            },
            0.18,
          );
        }

        if (asides.length > 0) {
          tl.from(
            asides,
            {
              y: 24,
              opacity: 0,
              duration: 0.7,
              stagger: 0.08,
              clearProps: "transform",
            },
            0.22,
          );
        }
      });
    },
    { scope: scopeRef },
  );

  return (
    <div ref={scopeRef} className={className}>
      {children}
    </div>
  );
}
