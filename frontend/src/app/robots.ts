import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/payment/", "/demo/", "/cloud/app/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
