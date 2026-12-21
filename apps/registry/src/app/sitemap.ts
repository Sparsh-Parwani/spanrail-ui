import type { MetadataRoute } from "next";
import { catalog } from "@spanrail/catalog";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    ...catalog.map((c) => ({ url: `${SITE_URL}/components/${c.name}`, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
