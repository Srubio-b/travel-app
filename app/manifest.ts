import type { MetadataRoute } from "next";
import { AGENCY_NAME } from "@/lib/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: AGENCY_NAME,
    short_name: "L&A Viajes",
    description:
      "Agencia de viajes en Colombia especializada en planes turísticos nacionales e internacionales.",
    start_url: "/es",
    display: "standalone",
    background_color: "#F6F9F8",
    theme_color: "#0B5E5B",
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
