"use client";

import type { ReactNode } from "react";
import { usePathname } from "@/lib/i18n/navigation";

/**
 * Renders the persistent floating WhatsApp button across public pages while
 * hiding it on /admin, /auth, and /paquetes/[slug] (which uses a mobile
 * bottom sticky conversion bar + desktop sidebar card).
 */
export function FloatingWhatsAppSlot({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const shouldHide =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/paquetes/");

  if (shouldHide) return null;

  return <div style={{ viewTransitionName: "floating-whatsapp" }}>{children}</div>;
}
