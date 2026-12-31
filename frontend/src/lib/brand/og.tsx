import type { ReactNode } from "react";
import { LOGO_COLORS, logoSvg } from "./logo-art";

/**
 * O molde das imagens de prévia de link (X, LinkedIn, WhatsApp): o fundo corvo, a pera nas cores da logo, o nome
 * e um rodapé. Cada página só passa o selo e o texto. Os textos passam de 9:1.
 */

export const OG_SIZE = { width: 1200, height: 630 };

/** as cores dos textos dentro do molde */
export const OG_COLORS = { bg: LOGO_COLORS.crow, ink: "#FFFFFF", soft: LOGO_COLORS.pear } as const;

const LOGO_SRC = `data:image/svg+xml;base64,${Buffer.from(logoSvg()).toString("base64")}`;

export function OgFrame({ badge, children, footer }: { badge: string; children: ReactNode; footer: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        backgroundColor: OG_COLORS.bg,
        color: OG_COLORS.ink,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_SRC} width={96} height={96} alt="" />
          <div style={{ display: "flex", fontSize: 58, fontWeight: 700, lineHeight: 1, letterSpacing: -1.5 }}>Pearcrow</div>
        </div>
        <div style={{ display: "flex", marginLeft: 8, fontSize: 22, fontWeight: 600, color: OG_COLORS.ink, border: `2px solid ${OG_COLORS.ink}`, borderRadius: 999, padding: "6px 18px" }}>{badge}</div>
      </div>
      {children}
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: OG_COLORS.soft }}>
        {footer}
      </div>
    </div>
  );
}
