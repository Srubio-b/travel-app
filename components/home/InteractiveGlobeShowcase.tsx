"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import createGlobe, { type Arc, type Globe, type Marker } from "cobe";
import { Link } from "@/lib/i18n/navigation";
import { FALLBACK_IMAGES } from "@/lib/config/images";
import {
  BOGOTA_COORDS,
  getDestinationCoordinates,
  latLngToGlobeAngles,
  projectGlobeMarker,
} from "@/lib/geo/destination-coords";
import { MagneticButton } from "@/components/shared/MagneticButton";
import { IconArrowRight, IconGlobe, IconMapPin } from "@/components/shared/Icons";

export interface GlobeDestinationItem {
  slug: string;
  name: string;
  country: string;
  region: string | null;
  description: string | null;
  imageUrl: string | null;
}

export interface InteractiveGlobeShowcaseProps {
  destinations: GlobeDestinationItem[];
  labels: {
    eyebrow: string;
    title: string;
    subtitle: string;
    dragHint: string;
    exploreCta: string;
    packagesAvailable: string;
  };
}

function extractShortSummary(raw: string | null): string {
  if (!raw) return "";
  const cleaned =
    raw
      .split(/\n+##\s+/)[0]
      ?.replace(/^##\s+/gm, "")
      .trim() ?? "";
  return cleaned.length > 155 ? `${cleaned.slice(0, 152).trim()}…` : cleaned;
}

const MARKER_HIT_RADIUS = 0.085;

/**
 * Interactive 3D WebGL Globe powered by cobe v2 (~5 KB gzipped) with flight arcs
 * from Colombia, directly clickable destination markers, viewport-aware RAF
 * suspension, and zero DOM style mutations for locked 60fps performance.
 */
export function InteractiveGlobeShowcase({ destinations, labels }: InteractiveGlobeShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const globeRef = useRef<Globe | null>(null);

  const [hasEnteredView, setHasEnteredView] = useState(false);
  const isVisibleRef = useRef(false);
  const resumeLoopRef = useRef<(() => void) | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const items = useMemo(
    () =>
      destinations.slice(0, 10).map((dest) => ({
        ...dest,
        coords: getDestinationCoordinates(dest.slug, dest.name, dest.country),
      })),
    [destinations],
  );

  const [activeSlug, setActiveSlug] = useState<string>(() => items[0]?.slug ?? "");
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const selected = items.find((item) => item.slug === activeSlug) ?? items[0] ?? null;
  const hoveredItem = hoveredSlug
    ? (items.find((item) => item.slug === hoveredSlug) ?? null)
    : null;

  const initialAngles = selected
    ? latLngToGlobeAngles(selected.coords[0], selected.coords[1])
    : { phi: 0, theta: 0.2 };
  const targetAnglesRef = useRef<{ phi: number; theta: number }>({ ...initialAngles });
  const currentAnglesRef = useRef<{ phi: number; theta: number }>({ ...initialAngles });

  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const dragPhiDeltaRef = useRef(0);
  const autoRotateRef = useRef(true);

  const markers = useMemo<Marker[]>(
    () =>
      items.map((item) => ({
        location: item.coords,
        size: item.slug === activeSlug ? 0.095 : 0.06,
        color: item.slug === activeSlug ? [0.99, 0.72, 0.25] : [0.42, 0.85, 0.8],
      })),
    [items, activeSlug],
  );

  const arcs = useMemo<Arc[]>(
    () =>
      items
        .filter((item) => {
          const dLat = Math.abs(item.coords[0] - BOGOTA_COORDS[0]);
          const dLng = Math.abs(item.coords[1] - BOGOTA_COORDS[1]);
          return dLat + dLng > 1.5;
        })
        .map((item) => ({
          from: BOGOTA_COORDS,
          to: item.coords,
          color: item.slug === activeSlug ? [0.99, 0.72, 0.25] : [0.32, 0.74, 0.7],
        })),
    [items, activeSlug],
  );

  const initialMarkersRef = useRef(markers);
  const initialArcsRef = useRef(arcs);

  useEffect(() => {
    initialMarkersRef.current = markers;
    initialArcsRef.current = arcs;
    globeRef.current?.update({ markers, arcs });
  }, [markers, arcs]);

  // Continuously track viewport visibility so WebGL stops ticking offscreen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        isVisibleRef.current = visible;
        if (visible) {
          setHasEnteredView(true);
          resumeLoopRef.current?.();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleSelectDestination = (slug: string, coords: [number, number]) => {
    setActiveSlug(slug);
    autoRotateRef.current = false;
    targetAnglesRef.current = latLngToGlobeAngles(coords[0], coords[1]);
  };

  const findHitMarker = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;

    const phi = currentAnglesRef.current.phi;
    const theta = currentAnglesRef.current.theta;

    let closest: (typeof items)[number] | null = null;
    let closestDist = MARKER_HIT_RADIUS;

    for (const item of items) {
      const proj = projectGlobeMarker(item.coords, phi, theta, 0.04);
      if (!proj.visible) continue;
      const dist = Math.hypot(nx - proj.x, ny - proj.y);
      if (dist < closestDist) {
        closestDist = dist;
        closest = item;
      }
    }

    return closest;
  };

  // Mount persistent cobe WebGL globe once when section enters viewport
  useEffect(() => {
    if (!hasEnteredView || webglUnavailable) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let size = canvas.offsetWidth || 460;

    const onResize = () => {
      if (!canvasRef.current || !globeRef.current) return;
      const nextSize = canvasRef.current.offsetWidth || 460;
      if (Math.abs(nextSize - size) > 2) {
        size = nextSize;
        globeRef.current.update({ width: size * 2, height: size * 2 });
      }
    };
    window.addEventListener("resize", onResize);

    try {
      const globe = createGlobe(canvas, {
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        width: size * 2,
        height: size * 2,
        phi: currentAnglesRef.current.phi,
        theta: currentAnglesRef.current.theta,
        dark: 1,
        diffuse: 1.25,
        mapSamples: 12000,
        mapBrightness: 5.5,
        mapBaseBrightness: 0.06,
        baseColor: [0.09, 0.24, 0.27],
        markerColor: [0.98, 0.68, 0.2],
        glowColor: [0.12, 0.42, 0.44],
        markers: initialMarkersRef.current,
        arcs: initialArcsRef.current,
        arcColor: [0.95, 0.68, 0.26],
        arcWidth: 1.4,
        arcHeight: 0.28,
        markerElevation: 0.04,
      });

      globeRef.current = globe;

      let rafId = 0;
      let running = false;
      const doublePi = Math.PI * 2;

      const animate = () => {
        if (!isVisibleRef.current) {
          running = false;
          rafId = 0;
          return;
        }

        if (!reducedMotion && autoRotateRef.current && pointerDownRef.current === null) {
          targetAnglesRef.current.phi += 0.0028;
        }

        const targetPhi = targetAnglesRef.current.phi + dragPhiDeltaRef.current;
        const deltaPhi = targetPhi - currentAnglesRef.current.phi;
        const distPos = ((deltaPhi % doublePi) + doublePi) % doublePi;
        const distNeg = distPos - doublePi;
        const shortestPhi = Math.abs(distPos) < Math.abs(distNeg) ? distPos : distNeg;

        currentAnglesRef.current.phi += shortestPhi * (reducedMotion ? 1 : 0.1);
        currentAnglesRef.current.theta +=
          (targetAnglesRef.current.theta - currentAnglesRef.current.theta) *
          (reducedMotion ? 1 : 0.1);

        globe.update({
          phi: currentAnglesRef.current.phi,
          theta: currentAnglesRef.current.theta,
        });

        rafId = window.requestAnimationFrame(animate);
      };

      const startLoop = () => {
        if (!running && isVisibleRef.current) {
          running = true;
          rafId = window.requestAnimationFrame(animate);
        }
      };

      resumeLoopRef.current = startLoop;
      startLoop();

      return () => {
        resumeLoopRef.current = null;
        running = false;
        if (rafId) window.cancelAnimationFrame(rafId);
        window.removeEventListener("resize", onResize);
        globe.destroy();
        globeRef.current = null;
      };
    } catch {
      window.removeEventListener("resize", onResize);
      const errFrame = window.requestAnimationFrame(() => setWebglUnavailable(true));
      return () => window.cancelAnimationFrame(errFrame);
    }
  }, [hasEnteredView, webglUnavailable]);

  if (items.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[#071619] py-20 text-white sm:py-28"
    >
      {/* Pure CSS atmospheric radial glow (no expensive blur filter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[540px] w-[720px] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,rgba(24,132,126,0.2),transparent_68%)]"
      />

      <div className="container-page relative z-10">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
            <IconGlobe className="h-3.5 w-3.5" />
            <span>{labels.eyebrow}</span>
          </p>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
            {labels.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-white/75 sm:text-lg">
            {labels.subtitle}
          </p>
        </div>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-12">
          {/* Interactive 3D WebGL Globe */}
          <div className="relative mx-auto flex w-full max-w-[500px] flex-col items-center lg:col-span-6">
            {!webglUnavailable ? (
              <div className="relative aspect-square w-full">
                <canvas
                  ref={canvasRef}
                  aria-label={labels.title}
                  onPointerDown={(e) => {
                    pointerDownRef.current = { x: e.clientX, y: e.clientY };
                    autoRotateRef.current = false;
                  }}
                  onPointerMove={(e) => {
                    if (pointerDownRef.current !== null) {
                      dragPhiDeltaRef.current = (e.clientX - pointerDownRef.current.x) * 0.0065;
                      return;
                    }
                    const hit = findHitMarker(e.clientX, e.clientY);
                    const nextSlug = hit?.slug ?? null;
                    if (nextSlug !== hoveredSlug) {
                      setHoveredSlug(nextSlug);
                    }
                  }}
                  onPointerUp={(e) => {
                    const down = pointerDownRef.current;
                    if (down) {
                      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
                      targetAnglesRef.current.phi += dragPhiDeltaRef.current;
                      dragPhiDeltaRef.current = 0;
                      pointerDownRef.current = null;

                      if (moved < 6) {
                        const hit = findHitMarker(e.clientX, e.clientY);
                        if (hit) {
                          handleSelectDestination(hit.slug, hit.coords);
                        }
                      }
                    }
                  }}
                  onPointerLeave={() => {
                    if (pointerDownRef.current !== null) {
                      targetAnglesRef.current.phi += dragPhiDeltaRef.current;
                      dragPhiDeltaRef.current = 0;
                      pointerDownRef.current = null;
                    }
                    if (hoveredSlug !== null) {
                      setHoveredSlug(null);
                    }
                  }}
                  style={{
                    width: "100%",
                    height: "100%",
                    contain: "layout paint size",
                    touchAction: "pan-y",
                  }}
                  className={hoveredItem ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"}
                />

                {hoveredItem ? (
                  <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-white/20 bg-black/75 px-3.5 py-1 text-xs font-semibold text-amber-200 backdrop-blur-md">
                    {hoveredItem.name}, {hoveredItem.country}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex aspect-square w-full items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/60">
                <IconGlobe className="h-20 w-20 opacity-40" />
              </div>
            )}

            <p className="mt-2 text-xs font-medium tracking-wide text-white/55">
              {labels.dragHint}
            </p>
          </div>

          {/* Destination selector pills + live preview card */}
          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap gap-2">
              {items.map((dest) => {
                const isSelected = selected?.slug === dest.slug;
                return (
                  <button
                    key={dest.slug}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectDestination(dest.slug, dest.coords)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
                      isSelected
                        ? "border-amber-300 bg-amber-300/15 text-amber-200 shadow-sm"
                        : "border-white/15 bg-white/5 text-white/80 hover:border-white/35 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <IconMapPin className="h-3.5 w-3.5 text-amber-300" />
                    <span>{dest.name}</span>
                  </button>
                );
              })}
            </div>

            {selected ? (
              <div className="overflow-hidden rounded-3xl border border-white/15 bg-white/[0.06] backdrop-blur-md">
                <div
                  key={selected.slug}
                  className="grid animate-[fade-in-up_260ms_ease-out] sm:grid-cols-12"
                >
                  <div className="relative aspect-[16/10] sm:col-span-5 sm:aspect-auto sm:min-h-[240px]">
                    <Image
                      src={selected.imageUrl ?? FALLBACK_IMAGES.card}
                      alt={selected.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 240px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-6 sm:col-span-7">
                    <div>
                      <p className="font-serif text-base italic text-amber-300">
                        {selected.region ? `${selected.region}, ` : ""}
                        {selected.country}
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold text-white">
                        {selected.name}
                      </h3>
                      {selected.description ? (
                        <p className="mt-2.5 text-sm leading-relaxed text-white/75">
                          {extractShortSummary(selected.description)}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <MagneticButton>
                        <Link
                          href={`/destinos/${selected.slug}`}
                          transitionTypes={["nav-forward"]}
                          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#071619] transition-colors hover:bg-white/90"
                        >
                          <span>{labels.exploreCta}</span>
                          <IconArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </MagneticButton>
                      <Link
                        href={`/paquetes?destino=${selected.slug}`}
                        transitionTypes={["nav-forward"]}
                        className="text-xs font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline"
                      >
                        {labels.packagesAvailable}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
