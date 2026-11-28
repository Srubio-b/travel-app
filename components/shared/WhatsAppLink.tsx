"use client";

import type { ReactNode } from "react";

export type WhatsAppTrackingContext = {
  source: string;
  locale?: string;
  packageId?: string;
  packageSlug?: string;
  destinationSlug?: string;
};

type WhatsAppLinkProps = {
  href: string;
  className?: string;
  ariaLabel?: string;
  tracking?: WhatsAppTrackingContext;
  children: ReactNode;
};

/**
 * Client link wrapper that records anonymized WhatsApp conversion clicks
 * without blocking or delaying navigation to wa.me.
 */
export function WhatsAppLink({
  href,
  className,
  ariaLabel,
  tracking,
  children,
}: WhatsAppLinkProps) {
  const handleClick = () => {
    if (!tracking) return;

    const payload = JSON.stringify({
      source: tracking.source,
      locale: tracking.locale === "en" ? "en" : "es",
      package_id: tracking.packageId ?? null,
      package_slug: tracking.packageSlug ?? null,
      destination_slug: tracking.destinationSlug ?? null,
      page_path:
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`.slice(0, 500)
          : null,
    });

    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const queued = navigator.sendBeacon(
        "/api/analytics/whatsapp",
        new Blob([payload], { type: "application/json" }),
      );
      if (queued) return;
    }

    void fetch("/api/analytics/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  };

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      onClick={handleClick}
      className={className}
    >
      {children}
    </a>
  );
}
