type PhotoCreditBadgeProps = {
  author?: string | null;
  source?: string;
  className?: string;
};

/**
 * Returns true when an image URL is served from Unsplash and should carry attribution.
 */
export function isUnsplashUrl(url?: string | null): boolean {
  return Boolean(url && url.includes("images.unsplash.com"));
}

/**
 * Minimal, tasteful bottom-right attribution badge for royalty-free photography.
 */
export function PhotoCreditBadge({
  author,
  source = "Unsplash",
  className = "",
}: PhotoCreditBadgeProps) {
  const label = author ? `Foto · ${author} · ${source}` : `Foto · ${source}`;

  return (
    <span
      className={`pointer-events-none absolute bottom-3 right-3 z-20 rounded-full border border-white/15 bg-black/35 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-white/75 backdrop-blur-xs sm:bottom-4 sm:right-5 ${className}`}
    >
      {label}
    </span>
  );
}
