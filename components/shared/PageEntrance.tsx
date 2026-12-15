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
              scale: 1.035,
              duration: 0.85,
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
              y: -8,
              opacity: 0,
              duration: 0.45,
              ease: "power2.out",
              stagger: 0.04,
              clearProps: "transform",
            },
            0.04,
          );
        }

        if (titles.length > 0) {
          tl.from(
            titles,
            {
              y: 18,
              opacity: 0,
              duration: 0.62,
              stagger: 0.05,
              clearProps: "transform",
            },
            0.05,
          );
        }

        if (subtitles.length > 0) {
          tl.from(
            subtitles,
            {
              y: 14,
              opacity: 0,
              duration: 0.58,
              stagger: 0.04,
              clearProps: "transform",
            },
            0.1,
          );
        }

        if (mediaCards.length > 0) {
          tl.from(
            mediaCards,
            {
              y: 16,
              scale: 0.99,
              opacity: 0,
              duration: 0.65,
              stagger: 0.06,
              clearProps: "transform",
            },
            0.08,
          );
        }

        if (lines.length > 0) {
          tl.from(
            lines,
            {
              scaleX: 0,
              transformOrigin: "left center",
              duration: 0.6,
              clearProps: "transform",
            },
            0.12,
          );
        }

        if (items.length > 0) {
          tl.from(
            items,
            {
              y: 14,
              opacity: 0,
              duration: 0.58,
              stagger: 0.05,
              clearProps: "transform",
            },
            0.12,
          );
        }

        if (asides.length > 0) {
          tl.from(
            asides,
            {
              y: 14,
              opacity: 0,
              duration: 0.62,
              stagger: 0.06,
              clearProps: "transform",
            },
            0.15,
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
