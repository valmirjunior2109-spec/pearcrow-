import { ImageResponse } from "next/og";
import { OG_COLORS, OG_SIZE, OgFrame } from "@/lib/brand/og";

/** The link preview: the promise on the brand green. */
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Pearcrow: know which clients actually make your agency money.";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <OgFrame badge="For digital agencies" footer="Real profit and margin for every client and project.">
        <div style={{ display: "flex", flexDirection: "column", fontSize: 70, fontWeight: 700, lineHeight: 1.08 }}>
          <div style={{ display: "flex", color: OG_COLORS.soft }}>Know which clients actually</div>
          <div style={{ display: "flex", color: OG_COLORS.ink }}>make your agency money.</div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
