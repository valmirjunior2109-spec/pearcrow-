import type { MetadataRoute } from "next";
import { FOUNDING_PLAN_ON_SALE } from "@/lib/founding";
import { GUIDES } from "@/lib/guides";
import { PLATFORMS } from "@/lib/platforms";
import { SITE_URL } from "@/lib/site";

const PAGES = ["/", "/pt", "/cloud", "/pt/cloud", "/check", "/pt/check", "/check/example", "/pt/check/example", ...(FOUNDING_PLAN_ON_SALE ? ["/founding", "/pt/founding"] : []), ...PLATFORMS.map((p) => `/app-checker/${p.slug}`), "/guides", ...GUIDES.map((g) => `/guides/${g.slug}`), "/privacy", "/terms", "/security", "/pt/security"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}`, changeFrequency: "weekly", priority: path === "/" || path === "/pt" ? 1 : path.endsWith("/cloud") || path === "/check" || path === "/pt/check" || path === "/founding" || path === "/pt/founding" ? 0.9 : path.startsWith("/app-checker/") || path.startsWith("/guides") ? 0.8 : 0.3 }));
}
