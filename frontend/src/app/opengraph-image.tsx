import { REPORT_UNLOCK_PRICES } from "@/lib/check/price";
import { ImageResponse } from "next/og";
import { OG_COLORS, OG_SIZE, OgFrame } from "@/lib/brand/og";

/** A prévia do link da home: a promessa da Pearcrow sobre o verde da marca, com a pera e a oferta no rodapé. */
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = `Pearcrow: know your AI-built app broke before your users do. Free check; full report for ${REPORT_UNLOCK_PRICES.en.label}.`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <OgFrame badge="For apps built with AI" footer={`Free check in a minute. Full report for ${REPORT_UNLOCK_PRICES.en.label}, one-time.`}>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 78, fontWeight: 700, lineHeight: 1.08 }}>
          <div style={{ display: "flex", color: OG_COLORS.soft }}>Know your app broke</div>
          <div style={{ display: "flex", color: OG_COLORS.ink }}>before your users do.</div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
