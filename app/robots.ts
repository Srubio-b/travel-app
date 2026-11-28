import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config/site";

export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL;

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/es/admin",
        "/en/admin",
        "/es/mi-cuenta",
        "/en/mi-cuenta",
        "/es/auth",
        "/en/auth",
        "/es/reservar",
        "/en/reservar",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
