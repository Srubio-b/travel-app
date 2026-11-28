import { ImageResponse } from "next/og";
import { createPublicClient } from "@/lib/supabase/public";
import { getPackageBySlug } from "@/lib/supabase/queries";
import { AGENCY_NAME, AGENCY_PHONE_DISPLAY } from "@/lib/config/site";
import { formatCOP } from "@/lib/format/currency";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PackageOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const isEnglish = locale === "en";
  const supabase = createPublicClient();
  const pkg = await getPackageBySlug(supabase, slug).catch(() => null);

  const title = pkg?.title ?? AGENCY_NAME;
  const scope = pkg
    ? pkg.isNational
      ? isEnglish
        ? "Domestic Package"
        : "Paquete Nacional"
      : isEnglish
        ? "International Package"
        : "Paquete Internacional"
    : "Colombia";
  const priceLine = pkg ? `${isEnglish ? "From" : "Desde"} ${formatCOP(pkg.price)}` : "";
  const durationLine = pkg
    ? `${pkg.durationDays} ${isEnglish ? (pkg.durationDays === 1 ? "day" : "days") : pkg.durationDays === 1 ? "día" : "días"}`
    : "";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 68px",
        background: "linear-gradient(135deg, #071619 0%, #0B5E5B 60%, #074543 100%)",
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
            background: "rgba(217, 119, 36, 0.22)",
            border: "1px solid rgba(246, 173, 85, 0.45)",
            color: "#F6AD55",
            fontSize: 20,
            fontWeight: 700,
          }}
        >
          {scope}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 980 }}>
        <div
          style={{
            fontSize: 58,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: "-0.03em",
          }}
        >
          {title}
        </div>
        {(priceLine || durationLine) && (
          <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 30 }}>
            {priceLine && <span style={{ color: "#F6AD55", fontWeight: 800 }}>{priceLine}</span>}
            {durationLine && (
              <span style={{ color: "rgba(255,255,255,0.82)" }}>{durationLine}</span>
            )}
          </div>
        )}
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
        <div>{isEnglish ? "Personalized WhatsApp quotes" : "Cotización directa por WhatsApp"}</div>
        <div style={{ fontWeight: 700, color: "#FFFFFF" }}>{AGENCY_PHONE_DISPLAY}</div>
      </div>
    </div>,
    { ...size },
  );
}
