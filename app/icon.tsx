import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0B5E5B",
        borderRadius: 8,
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: 800,
        letterSpacing: "-0.04em",
        fontFamily: "sans-serif",
      }}
    >
      L<span style={{ color: "#D97724" }}>&amp;</span>A
    </div>,
    { ...size },
  );
}
