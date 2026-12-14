import { ImageResponse } from "next/og";
import { isLocale, type Locale } from "@/lib/i18n";
import { siteUrl } from "@/lib/format";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "edge";

export const alt = "Setu — News, calendar, weather and prices";

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const host = new URL(siteUrl()).host;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#17120f",
          color: "#faf7f2",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 16,
              backgroundColor: "#b3202a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 40,
              fontWeight: 700,
              color: "#faf7f2",
            }}
          >
            S
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: 2 }}>SETU</div>
            <div style={{ fontSize: 20, color: "#d8cbb8", letterSpacing: 6 }}>
              ENGLISH · NEPALI · DEUTSCH
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.15, maxWidth: 980 }}>
            {locale === "ne"
              ? "समाचार, पात्रो, मौसम र मूल्यहरू"
              : locale === "de"
                ? "Nachrichten, Kalender, Wetter und Preise"
                : "News, calendar, weather and prices"}
          </div>
          <div style={{ fontSize: 26, color: "#d8cbb8" }}>
            {locale === "ne"
              ? "लाइभ पात्रो · मौसम · मूल्यहरू"
              : locale === "de"
                ? "Live-Kalender · Wetter · Preise"
                : "Live calendar · Weather · Prices"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "2px solid #3d332d",
            paddingTop: 24,
            fontSize: 20,
            color: "#a89a8a",
          }}
        >
          <span>{host}</span>
          <span>Independent · Reader-supported</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
