import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatMonthDay } from "@/lib/draft-status";
import { readSharedDraft } from "@/lib/shared-draft";
import { SITE_NAME } from "@/lib/site";
import { whiteContrast } from "@/lib/utils";
import SharedDraftView from "./SharedDraftView";

interface Props {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const draft = readSharedDraft(code);
  // Endless addresses with near copies of each other are not for search engines.
  if (!draft) return { title: "Mock Draft Not Found", robots: { index: false } };
  const mine = draft.picks.filter((p) => draft.teams.includes(p.teamAbbr));
  const names = (mine.length ? mine : draft.picks).slice(0, 3).map((p) => p.prospect.name);
  const title = draft.title.replace("mock draft", "Mock Draft");
  const description = `${new Intl.ListFormat("en-US").format(draft.picks.length > names.length ? [...names, "more"] : names)}. See every pick, then make your own.`;
  const socialTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    robots: { index: false },
    alternates: { canonical: "/mock" },
    // No images here: naming any would replace the preview picture in opengraph-image.tsx.
    openGraph: { title: socialTitle, description, type: "website", url: `/mock/${code}`, siteName: SITE_NAME },
    twitter: { card: "summary_large_image", title: socialTitle, description },
  };
}

export default async function Page({ params }: Props) {
  const draft = readSharedDraft((await params).code);
  if (!draft) notFound();
  return <SharedDraftView draft={draft} day={formatMonthDay(draft.day)} lightField={!!draft.team && whiteContrast(draft.team.color) < 3} />;
}
