import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(145deg, #0B5E5B 0%, #071619 100%)",
        borderRadius: 36,
        color: "#FFFFFF",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 64,
          fontWeight: 800,
          letterSpacing: "-0.04em",
          lineHeight: 1,
        }}
      >
        L<span style={{ color: "#D97724" }}>&amp;</span>A
      </div>
      <div
        style={{
          marginTop: 8,
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: "0.14em",
          color: "rgba(255,255,255,0.8)",
        }}
      >
        VIAJES
      </div>
    </div>,
    { ...size },
  );
}
