import type { Metadata } from "next";
import { OG_IMAGE, SITE_NAME } from "./site";

interface PageMetadata {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: "website" | "profile";
}

/** Title, description, canonical URL and social cards for one page. */
export function pageMetadata({ title, description, path, keywords, type = "website" }: PageMetadata): Metadata {
  const socialTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: {
      title: socialTitle,
      description,
      type,
      url: path,
      siteName: SITE_NAME,
      images: [{ url: OG_IMAGE, width: 512, height: 512, alt: SITE_NAME }],
    },
    twitter: { card: "summary", title: socialTitle, description, images: [OG_IMAGE] },
  };
}
