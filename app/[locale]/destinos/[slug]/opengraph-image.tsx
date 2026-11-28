import { ImageResponse } from "next/og";
import { createPublicClient } from "@/lib/supabase/public";
import { getDestinationBySlug } from "@/lib/supabase/queries";
import { AGENCY_NAME, AGENCY_PHONE_DISPLAY } from "@/lib/config/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function DestinationOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const isEnglish = locale === "en";
  const supabase = createPublicClient();
  const destination = await getDestinationBySlug(supabase, slug).catch(() => null);

  const name = destination?.name ?? AGENCY_NAME;
  const location = destination
    ? `${destination.region ? `${destination.region}, ` : ""}${destination.country}`
    : "Colombia";
  const count = destination?.packages.length ?? 0;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 68px",
        background: "linear-gradient(135deg, #071619 0%, #0B5E5B 58%, #103A40 100%)",
        color: "#FFFFFF",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 24, fontWeight: 700, color: "rgba(255,255,255,0.9)" }}>
          L&amp;A Viajes y Aventuras
        </div>
        <div
          style={{
            padding: "10px 22px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.14)",
            border: "1px solid rgba(255,255,255,0.28)",
            fontSize: 20,
            fontWeight: 700,
          }}
        >
          {location}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 960 }}>
        <div
          style={{
            fontSize: 68,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
          }}
        >
          {name}
        </div>
        <div style={{ fontSize: 28, color: "rgba(255,255,255,0.82)" }}>
          {count > 0
            ? isEnglish
              ? `${count} active travel packages available`
              : `${count} paquetes turísticos disponibles`
            : isEnglish
              ? "Tailored travel plans from Colombia"
              : "Planes turísticos diseñados a tu medida"}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "1px solid rgba(255,255,255,0.2)",
          paddingTop: 22,
          fontSize: 22,
          color: "rgba(255,255,255,0.8)",
        }}
      >
        <div>{isEnglish ? "Explore destinations & routes" : "Explora destinos y rutas"}</div>
        <div style={{ fontWeight: 700, color: "#F6AD55" }}>{AGENCY_PHONE_DISPLAY}</div>
      </div>
    </div>,
    { ...size },
  );
}
