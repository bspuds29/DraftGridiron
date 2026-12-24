import type { MetadataRoute } from "next";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/players`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/mock`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/teams`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/compare`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/analytics`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/redraft`, changeFrequency: "monthly", priority: 0.6 },
  ];
  const players: MetadataRoute.Sitemap = SEED_PROSPECTS.map((p) => ({
    url: `${SITE_URL}/players/${p.slug}`,
    changeFrequency: "weekly",
    priority: 0.5,
  }));
  return [...pages, ...players];
}
