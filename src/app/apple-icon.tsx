import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", borderRadius: 36, background: "#2A0E2E", color: "#F2BA65", fontSize: 124, fontWeight: 800, fontFamily: "Arial, sans-serif" }}>R<span style={{ color: "#E9A9D0", fontSize: 55, alignSelf: "flex-end", marginBottom: 30 }}>.</span></div>,
    size,
  );
}
