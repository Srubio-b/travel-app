import { Link } from "@/lib/i18n/navigation";

type LogoProps = {
  variant?: "default" | "light";
  compact?: boolean;
  transitionTypes?: string[];
};

/**
 * Refined boutique brand crest & editorial Serif/Sans wordmark for L&A Viajes y Aventuras.
 * Features a precision meridian arc framing a stylized horizon & alpine peak with
 * high-contrast ink/ivory polarity for both frosted headers and dark hero overlays.
 */
export function Logo({
  variant = "default",
  compact = false,
  transitionTypes = ["nav-back"],
}: LogoProps) {
  const isLight = variant === "light";

  return (
    <Link
      href="/"
      transitionTypes={transitionTypes}
      className={`group inline-flex items-center gap-3 rounded-xl py-1 pr-1 focus-visible:outline-2 focus-visible:outline-primary ${
        isLight ? "text-white" : "text-fg"
      }`}
    >
      {/* Precision meridian emblem */}
      <span
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-300 group-hover:scale-105 ${
          isLight
            ? "border-white/30 bg-white/[0.08] text-white backdrop-blur-sm group-hover:border-amber-200/70"
            : "border-border bg-surface text-fg shadow-xs group-hover:border-primary/50"
        }`}
        aria-hidden="true"
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 36 36"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Open meridian ring */}
          <path d="M29.5 13.5A12.5 12.5 0 1 0 30.2 21" className="opacity-85" />
          {/* Golden polar star dot */}
          <circle
            cx="26.8"
            cy="9.2"
            r="1.9"
            fill={isLight ? "#fcd34d" : "var(--accent)"}
            stroke="none"
          />
          {/* Minimalist mountain ridge & sea horizon */}
          <path d="M9.5 22.5 L15.5 14.2 L20.4 20.5 L23.5 17 L27 22.5" />
          <path d="M8.5 25.2c3-1.4 6-1.4 9 0s6 1.4 9.5 0" className="opacity-70" />
        </svg>
      </span>

      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.15rem] font-bold tracking-[0.14em]">
          L
          <span
            className={`mx-[1px] font-serif text-[1.3rem] font-normal italic ${
              isLight ? "text-amber-300" : "text-primary"
            }`}
          >
            &amp;
          </span>
          A
        </span>
        {!compact && (
          <span
            className={`mt-1 hidden text-[9.5px] font-semibold uppercase tracking-[0.24em] sm:block ${
              isLight ? "text-white/75" : "text-muted"
            }`}
          >
            Viajes &amp; Aventuras
          </span>
        )}
      </span>
    </Link>
  );
}
