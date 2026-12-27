export interface EditorialPhotoSpec {
  url: string;
  author: string | null;
  source: string;
}

/**
 * Curated royalty-free Unsplash photographs (Unsplash License, commercial use
 * permitted) with photographer provenance for subtle bottom-corner attribution.
 */
export const EDITORIAL_PHOTOS = {
  homeHero: {
    url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=85&auto=format&fit=crop",
    author: "Sean Oulashin",
    source: "Unsplash",
  },
  packagesHeader: {
    url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&q=85&auto=format&fit=crop",
    author: "Kalen Emsley",
    source: "Unsplash",
  },
  destinationsHeader: {
    url: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1920&q=85&auto=format&fit=crop",
    author: "Kilarov Zaneit",
    source: "Unsplash",
  },
  guidesHeader: {
    url: "https://images.unsplash.com/photo-1488085061387-422e29b40080?w=1920&q=85&auto=format&fit=crop",
    author: null,
    source: "Unsplash",
  },
  aboutHeader: {
    url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1920&q=85&auto=format&fit=crop",
    author: "Benjamin Voros",
    source: "Unsplash",
  },
} as const satisfies Record<string, EditorialPhotoSpec>;
