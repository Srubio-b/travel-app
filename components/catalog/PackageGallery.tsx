"use client";

import {
  ViewTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { IconChevronLeft, IconChevronRight, IconExpand, IconX } from "@/components/shared/Icons";
import { FALLBACK_IMAGES } from "@/lib/config/images";

type GalleryImage = {
  url: string;
  altText: string | null;
};

type PackageGalleryProps = {
  images: GalleryImage[];
  title: string;
  sharedTransitionName?: string;
  labels: {
    openGallery: string;
    closeGallery: string;
    previousPhoto: string;
    nextPhoto: string;
    viewAllPhotos: string;
    morePhotos: string;
  };
};

const emptySubscribe = () => () => {};

export function PackageGallery({
  images,
  title,
  sharedTransitionName,
  labels,
}: PackageGalleryProps) {
  const safeImages =
    images.length > 0 ? images : [{ url: FALLBACK_IMAGES.destinationHero, altText: title }];
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const total = safeImages.length;

  const openAt = useCallback((idx: number) => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setActiveIndex(idx);
  }, []);

  const close = useCallback(() => {
    setActiveIndex(null);
    const target = previousFocusRef.current;
    previousFocusRef.current = null;
    if (target) {
      window.requestAnimationFrame(() => target.focus());
    }
  }, []);
  const prev = useCallback(() => {
    setActiveIndex((idx) => (idx === null ? null : (idx - 1 + total) % total));
  }, [total]);
  const next = useCallback(() => {
    setActiveIndex((idx) => (idx === null ? null : (idx + 1) % total));
  }, [total]);

  useEffect(() => {
    if (activeIndex === null) return;

    const focusId = window.requestAnimationFrame(() => closeBtnRef.current?.focus());

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    }

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    return () => {
      window.cancelAnimationFrame(focusId);
      document.removeEventListener("keydown", onKeyDown);
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [activeIndex, close, prev, next]);

  const primary = safeImages[0];
  const secondary = safeImages.slice(1, 5);

  function renderPrimaryImage(sizes: string) {
    const imgBox = (
      <div className="absolute inset-0">
        <Image
          src={primary.url}
          alt={primary.altText ?? title}
          fill
          priority
          sizes={sizes}
          className="object-cover transition-transform duration-500 ease-out-expo group-hover:scale-[1.03]"
        />
      </div>
    );

    if (!sharedTransitionName) return imgBox;

    return (
      <ViewTransition name={sharedTransitionName} share="morph" default="none">
        {imgBox}
      </ViewTransition>
    );
  }

  return (
    <>
      <div className="relative">
        {total === 1 && (
          <button
            type="button"
            onClick={() => openAt(0)}
            aria-label={labels.openGallery}
            className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl bg-surface-subtle sm:aspect-[21/9]"
          >
            {renderPrimaryImage("(max-width: 1280px) 100vw, 1248px")}
          </button>
        )}

        {total === 2 && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <button
              type="button"
              onClick={() => openAt(0)}
              aria-label={labels.openGallery}
              className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-surface-subtle md:col-span-7 md:aspect-[16/10]"
            >
              {renderPrimaryImage("(max-width: 768px) 100vw, 60vw")}
            </button>
            <button
              type="button"
              onClick={() => openAt(1)}
              aria-label={labels.openGallery}
              className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-surface-subtle md:col-span-5 md:aspect-auto"
            >
              <Image
                src={secondary[0].url}
                alt={secondary[0].altText ?? title}
                fill
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-cover transition-transform duration-500 ease-out-expo group-hover:scale-[1.03]"
              />
            </button>
          </div>
        )}

        {total >= 3 && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <button
              type="button"
              onClick={() => openAt(0)}
              aria-label={labels.openGallery}
              className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-surface-subtle md:col-span-7 md:min-h-[400px]"
            >
              {renderPrimaryImage("(max-width: 768px) 100vw, 60vw")}
            </button>

            <div className="grid grid-cols-2 gap-3 md:col-span-5">
              {secondary.map((img, i) => {
                const isLastVisible = i === secondary.length - 1 && total > 5;
                return (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => openAt(i + 1)}
                    aria-label={labels.openGallery}
                    className={`group relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-surface-subtle md:aspect-auto ${
                      secondary.length === 2 ? "md:col-span-2" : ""
                    }`}
                  >
                    <Image
                      src={img.url}
                      alt={img.altText ?? title}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 ease-out-expo group-hover:scale-105"
                    />
                    {isLastVisible && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">
                        {labels.morePhotos}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* View all photos button */}
        {total > 1 && (
          <button
            type="button"
            onClick={() => openAt(0)}
            className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/65 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/80"
          >
            <IconExpand className="h-3.5 w-3.5" />
            <span>{labels.viewAllPhotos}</span>
          </button>
        )}
      </div>

      {/* Lightbox modal */}
      {isMounted &&
        activeIndex !== null &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={labels.openGallery}
            className="fixed inset-0 z-[90] flex animate-[fade-in_180ms_ease-out] flex-col justify-between bg-black/95 p-4 text-white sm:p-6"
            onClick={close}
          >
            {/* Top bar */}
            <div className="flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
              <span className="text-sm font-semibold tabular-nums text-white/80">
                {activeIndex + 1} / {total}
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={close}
                aria-label={labels.closeGallery}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <IconX className="h-5 w-5" />
              </button>
            </div>

            {/* Active photo */}
            <div
              className="relative mx-auto flex h-[70vh] w-full max-w-5xl items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={safeImages[activeIndex].url}
                alt={safeImages[activeIndex].altText ?? title}
                fill
                sizes="100vw"
                className="object-contain"
              />

              {total > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prev}
                    aria-label={labels.previousPhoto}
                    className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/85"
                  >
                    <IconChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    aria-label={labels.nextPhoto}
                    className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/85"
                  >
                    <IconChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            {/* Caption */}
            <p className="text-center text-sm text-white/75">
              {safeImages[activeIndex].altText ?? title}
            </p>
          </div>,
          document.body,
        )}
    </>
  );
}
