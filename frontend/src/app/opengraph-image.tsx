import { ImageResponse } from "next/og";
import { OG_COLORS, OG_SIZE, OgFrame } from "@/lib/brand/og";

/** A prévia do link da home: a promessa da Pearcrow sobre o corvo, com a pera e o convite no rodapé. */
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Pearcrow: find where your AI-built app is breaking in production. Open source, one line, no account.";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <OgFrame badge="Open source" footer="Paste one line, open your live app, see what it was hiding. No account.">
        <div style={{ display: "flex", flexDirection: "column", fontSize: 78, fontWeight: 700, lineHeight: 1.08 }}>
          <div style={{ display: "flex", color: OG_COLORS.soft }}>Find where your AI-built app</div>
          <div style={{ display: "flex", color: OG_COLORS.ink }}>is breaking in production.</div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
