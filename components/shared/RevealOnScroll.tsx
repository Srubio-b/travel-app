"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type RevealOnScrollProps = {
  children: ReactNode;
  className?: string;
  variant?: "rise" | "clip";
  refreshKey?: string | number;
};

/**
 * Reveals direct children as they enter the viewport — batched with a stagger
 * (40-80ms per item, expo-out arrival per DESIGN.md's motion doctrine).
 * Items already inside the viewport reveal immediately so dynamic filtering or
 * route transitions never leave visible cards stuck at opacity 0.
 */
export function RevealOnScroll({
  children,
  className,
  variant = "rise",
  refreshKey,
}: RevealOnScrollProps) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const items = Array.from(scopeRef.current?.children ?? []) as HTMLElement[];
        if (items.length === 0) return;

        const foldLimit = window.innerHeight * 0.94;
        const inViewNow: HTMLElement[] = [];
        const belowFold: HTMLElement[] = [];

        for (const item of items) {
          if (item.getBoundingClientRect().top < foldLimit) {
            inViewNow.push(item);
          } else {
            belowFold.push(item);
          }
        }

        if (variant === "clip") {
          if (inViewNow.length > 0) {
            gsap.fromTo(
              inViewNow,
              { y: 16, opacity: 0, clipPath: "inset(6% 0% 0% 0% round 20px)" },
              {
                y: 0,
                opacity: 1,
                clipPath: "inset(0% 0% 0% 0% round 20px)",
                duration: 0.68,
                ease: "expo.out",
                stagger: 0.055,
                overwrite: true,
                clearProps: "transform,clipPath",
              },
            );
          }

          if (belowFold.length > 0) {
            gsap.set(belowFold, {
              y: 20,
              opacity: 0,
              clipPath: "inset(8% 0% 0% 0% round 20px)",
            });

            ScrollTrigger.batch(belowFold, {
              start: "top 88%",
              once: true,
              onEnter: (batch) => {
                gsap.to(batch, {
                  y: 0,
                  opacity: 1,
                  clipPath: "inset(0% 0% 0% 0% round 20px)",
                  duration: 0.78,
                  ease: "expo.out",
                  stagger: 0.07,
                  overwrite: true,
                  clearProps: "transform,clipPath",
                });
              },
            });
          }

          ScrollTrigger.refresh();
          return;
        }

        if (inViewNow.length > 0) {
          gsap.fromTo(
            inViewNow,
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.54,
              ease: "expo.out",
              stagger: 0.05,
              overwrite: true,
              clearProps: "transform",
            },
          );
        }

        if (belowFold.length > 0) {
          gsap.set(belowFold, { y: 24, opacity: 0 });

          ScrollTrigger.batch(belowFold, {
            start: "top 88%",
            once: true,
            onEnter: (batch) => {
              gsap.to(batch, {
                y: 0,
                opacity: 1,
                duration: 0.6,
                ease: "expo.out",
                stagger: 0.06,
                overwrite: true,
                clearProps: "transform",
              });
            },
          });
        }

        ScrollTrigger.refresh();
      });
    },
    { scope: scopeRef, dependencies: [variant, refreshKey], revertOnUpdate: true },
  );

  return (
    <div ref={scopeRef} className={className}>
      {children}
    </div>
  );
}
