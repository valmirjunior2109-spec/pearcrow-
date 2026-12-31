import { ImageResponse } from "next/og";
import { OG_COLORS, OG_SIZE, OgFrame } from "@/lib/brand/og";

/** A prévia do link do teste grátis. */
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Pearcrow free AI app checker: test your app in a real browser.";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <OgFrame badge="Pearcrow Check · Free" footer="Paste your URL. Find crashes, failed requests and broken pages in a real browser.">
        <div style={{ display: "flex", flexDirection: "column", fontSize: 72, fontWeight: 700, lineHeight: 1.1 }}>
          <div style={{ display: "flex", color: OG_COLORS.soft }}>Is your AI-built app</div>
          <div style={{ display: "flex" }}>actually working?</div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
