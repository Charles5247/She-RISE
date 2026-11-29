import { ImageResponse } from "next/og";

export const alt = "SheRISE — A place to rise. A path forward.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 84px", background: "linear-gradient(120deg, #2A0E2E 0%, #4b214c 65%, #8b3f70 100%)", color: "white", fontFamily: "Arial, sans-serif" }}>
      <div style={{ display: "flex", fontSize: 48, fontWeight: 800, letterSpacing: -2 }}>She<span style={{ color: "#e9a9d0" }}>RISE</span><span style={{ color: "#f2ba65" }}>.</span></div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 82, fontWeight: 800, letterSpacing: -4, lineHeight: 1.12 }}>
        <span>A place to rise.</span>
        <span style={{ color: "#f2ba65" }}>A path forward.</span>
      </div>
      <div style={{ display: "flex", fontSize: 27, color: "#f3e8ef" }}>Built for women. Rooted in community.</div>
    </div>,
    size,
  );
}
