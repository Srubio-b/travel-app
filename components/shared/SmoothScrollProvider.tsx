"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const ADMIN_PATH_RE = /(?:^\/(?:es|en))?\/admin(?:\/|$)/;

/**
 * Persistent inertial smooth scrolling (Lenis) synced with GSAP ScrollTrigger plus
 * a subtle top exploration progress bar. Skipped on /admin routes and under
 * prefers-reduced-motion. Mounted in [locale]/layout.tsx so route ViewTransitions
 * start directly with <PageTransition> inside each page.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = ADMIN_PATH_RE.test(pathname);
  const progressRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (isAdmin) return;

    const bar = progressRef.current;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.2,
    });
    lenisRef.current = lenis;

    const onScroll = ({ progress }: { progress: number }) => {
      ScrollTrigger.update();
      if (bar) {
        bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
      }
    };

    lenis.on("scroll", onScroll);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      lenis.off("scroll", onScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) return;
    if (window.location.hash) return;
    lenisRef.current?.scrollTo(0, { immediate: true });
    if (progressRef.current) {
      progressRef.current.style.transform = "scaleX(0)";
    }
  }, [pathname, isAdmin]);

  return (
    <>
      {!isAdmin && (
        <div
          ref={progressRef}
          aria-hidden="true"
          style={{ viewTransitionName: "scroll-progress" }}
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-primary via-accent to-primary will-change-transform"
        />
      )}
      {children}
    </>
  );
}
