import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://draftgridiron.vercel.app";
  const now = new Date();
  return [
    { url: base,                    lastModified: now, changeFrequency: "daily",   priority: 1.0 },
    { url: `${base}/players`,       lastModified: now, changeFrequency: "daily",   priority: 0.9 },
    { url: `${base}/mock`,          lastModified: now, changeFrequency: "weekly",  priority: 0.9 },
    { url: `${base}/teams`,         lastModified: now, changeFrequency: "weekly",  priority: 0.8 },
    { url: `${base}/compare`,       lastModified: now, changeFrequency: "weekly",  priority: 0.8 },
    { url: `${base}/analytics`,     lastModified: now, changeFrequency: "weekly",  priority: 0.7 },
    { url: `${base}/redraft`,       lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];
}
