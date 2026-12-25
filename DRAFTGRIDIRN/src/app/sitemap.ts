import type { MetadataRoute } from "next";
import { getCollegeSummaries } from "@/lib/colleges";
import { PLAYER_SLUGS } from "@/lib/player-pages";
import { SITE_URL } from "@/lib/site";
import { TEAMS, teamSlug } from "@/lib/teams";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/players`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/declarations`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/trends`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/mock`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/teams`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/colleges`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/compare`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/analytics`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/guess`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/following`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE_URL}/this-or-that`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/trade`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/combine`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/watch`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/how-we-did`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/redraft`, changeFrequency: "monthly", priority: 0.6 },
  ];
  const players: MetadataRoute.Sitemap = PLAYER_SLUGS.map((slug) => ({
    url: `${SITE_URL}/players/${slug}`,
    changeFrequency: "weekly",
    priority: 0.5,
  }));
  const teams: MetadataRoute.Sitemap = TEAMS.map((team) => ({
    url: `${SITE_URL}/teams/${teamSlug(team)}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));
  const colleges: MetadataRoute.Sitemap = getCollegeSummaries().map(({ slug }) => ({
    url: `${SITE_URL}/colleges/${slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));
  return [...pages, ...teams, ...colleges, ...players];
}
