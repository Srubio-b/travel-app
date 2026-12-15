"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const ADMIN_PATH_RE = /(?:^\/(?:es|en))?\/admin(?:\/|$)/;

/**
 * Persistent inertial smooth scrolling (Lenis) synced with GSAP ScrollTrigger plus
 * a subtle top exploration progress bar and a delayed (>140ms) route-pending shimmer.
 * Skipped on /admin routes and respects browser back/forward (popstate) scroll position.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = ADMIN_PATH_RE.test(pathname);
  const progressRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const isPopStateRef = useRef(false);
  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSafetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [navPending, setNavPending] = useState(false);

  useEffect(() => {
    const onPopState = () => {
      isPopStateRef.current = true;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Show a subtle top shimmer bar if an internal route navigation takes >140ms
  useEffect(() => {
    if (isAdmin) return;

    const clearPendingTimers = () => {
      if (pendingTimerRef.current) {
        clearTimeout(pendingTimerRef.current);
        pendingTimerRef.current = null;
      }
      if (pendingSafetyRef.current) {
        clearTimeout(pendingSafetyRef.current);
        pendingSafetyRef.current = null;
      }
    };

    const onDocumentClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const anchor = (e.target as Element | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;

      let targetUrl: URL;
      try {
        targetUrl = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }
      if (targetUrl.origin !== window.location.origin) return;
      if (
        targetUrl.pathname === window.location.pathname &&
        targetUrl.search === window.location.search
      ) {
        return;
      }

      clearPendingTimers();
      pendingTimerRef.current = setTimeout(() => setNavPending(true), 140);
      pendingSafetyRef.current = setTimeout(() => setNavPending(false), 5000);
    };

    document.addEventListener("click", onDocumentClick);
    return () => {
      document.removeEventListener("click", onDocumentClick);
      clearPendingTimers();
    };
  }, [isAdmin]);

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
    if (pendingTimerRef.current) {
      clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    if (pendingSafetyRef.current) {
      clearTimeout(pendingSafetyRef.current);
      pendingSafetyRef.current = null;
    }
    const clearId = window.requestAnimationFrame(() => setNavPending(false));

    if (isAdmin) {
      return () => window.cancelAnimationFrame(clearId);
    }

    const wasPopState = isPopStateRef.current;
    isPopStateRef.current = false;

    if (!wasPopState && !window.location.hash) {
      lenisRef.current?.scrollTo(0, { immediate: true });
      if (progressRef.current) {
        progressRef.current.style.transform = "scaleX(0)";
      }
    }

    const refreshId = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      window.cancelAnimationFrame(clearId);
      window.cancelAnimationFrame(refreshId);
    };
  }, [pathname, isAdmin]);

  return (
    <>
      {!isAdmin && (
        <>
          <div
            ref={progressRef}
            aria-hidden="true"
            style={{ viewTransitionName: "scroll-progress" }}
            className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-primary via-accent to-primary will-change-transform"
          />
          {navPending && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] overflow-hidden bg-primary/15"
            >
              <div className="h-full w-1/2 animate-[nav-shimmer_950ms_ease-in-out_infinite] bg-gradient-to-r from-transparent via-accent to-transparent" />
            </div>
          )}
        </>
      )}
      {children}
    </>
  );
}
