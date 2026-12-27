import { ImageResponse } from "next/og";
import { AGENCY_NAME } from "@/lib/config/site";

export const alt = AGENCY_NAME;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isEnglish = locale === "en";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: "linear-gradient(135deg, #071619 0%, #0B5E5B 55%, #074543 100%)",
        color: "#FFFFFF",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 56,
            height: 56,
            borderRadius: 16,
            background: "rgba(255,255,255,0.14)",
            border: "1px solid rgba(255,255,255,0.28)",
            fontSize: 24,
            fontWeight: 800,
          }}
        >
          L<span style={{ color: "#D97724" }}>&amp;</span>A
        </div>
        <div style={{ fontSize: 24, fontWeight: 700, color: "rgba(255,255,255,0.9)" }}>
          {AGENCY_NAME}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 920 }}>
        <div
          style={{
            fontSize: 60,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: "-0.03em",
          }}
        >
          {isEnglish
            ? "Thoughtful trips planned from Colombia"
            : "Viajes pensados contigo, desde Colombia"}
        </div>
        <div
          style={{
            fontSize: 28,
            lineHeight: 1.4,
            color: "rgba(255,255,255,0.82)",
          }}
        >
          {isEnglish
            ? "Domestic and international travel packages from Colombia with personal WhatsApp guidance."
            : "Paquetes turísticos nacionales e internacionales con asesoría personalizada vía WhatsApp."}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "1px solid rgba(255,255,255,0.2)",
          paddingTop: 24,
          fontSize: 20,
          color: "rgba(255,255,255,0.75)",
        }}
      >
        <div>Colombia, Nacional e Internacional</div>
        <div style={{ color: "#F6AD55", fontWeight: 700 }}>WhatsApp +57 318 370 0886</div>
      </div>
    </div>,
    { ...size },
  );
}
