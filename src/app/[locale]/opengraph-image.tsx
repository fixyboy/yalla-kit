import { ImageResponse } from "next/og";
import { appConfig } from "@/config/app.config";

// Default social-share image for every page (Open Graph + Twitter). Next
// wires the meta tags automatically from this file convention.
export const alt = appConfig.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Branded, language-neutral OG image. We deliberately render the app name
 * (Latin by default) and a short English descriptor, NOT the localized
 * page title: next/og's renderer (satori) does not shape Arabic letters,
 * so Arabic text would come out disconnected. A founder who wants
 * per-page or Arabic art can drop a static image at the same path or add
 * a custom opengraph-image per route. See docs.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #0b1020 0%, #1a2340 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 88,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
          }}
        >
          {appConfig.name}
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 36,
            color: "rgba(255,255,255,0.72)",
            maxWidth: 900,
          }}
        >
          From idea to a live app, built entirely with AI
        </div>
        <div
          style={{
            marginTop: "auto",
            fontSize: 26,
            color: "rgba(255,255,255,0.5)",
          }}
        >
          Arabic-first · Next.js + Supabase
        </div>
      </div>
    ),
    { ...size },
  );
}
