import { ImageResponse } from "next/og";
import { OG_COLORS, OG_SIZE, OgFrame } from "@/lib/brand/og";
import { parseSharedProblem, PROBE_AREAS, PROBE_CAUSES } from "@/lib/probe";

/** A prévia do link /e: o tipo do problema, a parte do app e o status. Só códigos fixos, nunca texto da URL. */
export function GET(request: Request) {
  const problem = parseSharedProblem(Object.fromEntries(new URL(request.url).searchParams));
  if (!problem) return new Response("Not found", { status: 404 });
  const { title, why } = PROBE_CAUSES[problem.cause];
  return new ImageResponse(
    (
      <OgFrame badge="Open source" footer="Find where your AI-built app is breaking. One script, no account.">
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 34, color: OG_COLORS.soft }}>{`${PROBE_AREAS[problem.area]}${problem.status ? ` · HTTP ${problem.status}` : ""}${problem.count > 1 ? ` · seen ${problem.count} times` : ""}`}</div>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.05, color: "#FFC2B8" }}>{title}</div>
          <div style={{ display: "flex", fontSize: 32, lineHeight: 1.3 }}>{why}</div>
        </div>
      </OgFrame>
    ),
    { ...OG_SIZE, headers: { "cache-control": "public, max-age=86400" } },
  );
}
