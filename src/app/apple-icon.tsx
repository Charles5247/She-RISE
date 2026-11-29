import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", width: "100%", height: "100%", borderRadius: 34, background: "#fff", fontFamily: "Arial, sans-serif", fontWeight: 900, lineHeight: 0.9 }}>
      <span style={{ color: "#2b1730", fontSize: 58 }}>She</span>
      <span style={{ display: "flex", color: "#a72b81", fontSize: 56 }}>RISE<span style={{ color: "#e6a342" }}>.</span></span>
    </div>,
    size,
  );
}
