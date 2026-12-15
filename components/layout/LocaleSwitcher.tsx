"use client";

import { startTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/lib/i18n/navigation";
import { routing, type Locale } from "@/lib/i18n/routing";

/**
 * Compact segmented locale pill (ES / EN).
 * Preserves the current pathname and query params when switching locale.
 */
export function LocaleSwitcher() {
  const t = useTranslations("localeSwitcher");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(nextLocale: Locale) {
    const query = searchParams.toString();
    const href = query ? `${pathname}?${query}` : pathname;
    startTransition(() => {
      router.replace(href, { locale: nextLocale });
    });
  }

  return (
    <div
      role="group"
      aria-label={t("label")}
      className="inline-flex items-center rounded-full border border-border bg-surface-subtle p-0.5"
    >
      {routing.locales.map((l) => {
        const active = locale === l;
        return (
          <button
            key={l}
            type="button"
            onClick={() => handleChange(l as Locale)}
            aria-label={`${t("label")}: ${t(l as "es" | "en")}`}
            aria-current={active ? "true" : undefined}
            className={`min-h-[32px] rounded-full px-2.5 text-xs font-semibold tracking-wide transition-all duration-150 ${
              active ? "bg-surface text-fg shadow-xs" : "text-muted hover:text-fg"
            }`}
          >
            {l.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
