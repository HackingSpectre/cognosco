import { ImageResponse } from "next/og";

export const alt = "Equinox, healthcare data intelligence";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#090909", color: "#fff", padding: 80 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="88" height="88" viewBox="0 0 64 64" fill="#fff">
            <path d="M35.6 8.271A24.5 24.5 0 1 0 35.6 55.729A24 24 0 1 1 35.6 8.271Z" />
            <path d="M50.728 22.5A21 21 0 1 0 50.728 41.5L31 41.5L31 36.5L47 36.5L47 27.5L31 27.5L31 22.5Z" />
          </svg>
          <div style={{ fontSize: 40, letterSpacing: 12, textTransform: "uppercase" }}>Equinox</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 64, lineHeight: 1.08, maxWidth: 960 }}>Turn fragmented healthcare data into actionable intelligence.</div>
          <div style={{ fontSize: 26, color: "#A8A8A8" }}>Healthcare data intelligence</div>
        </div>
      </div>
    ),
    size,
  );
}
