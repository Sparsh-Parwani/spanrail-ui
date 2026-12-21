import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // /mcp is a JSON-RPC endpoint, not a page; keep crawlers off it.
    rules: { userAgent: "*", allow: "/", disallow: ["/mcp"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
