import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatMonthDay } from "@/lib/draft-status";
import { readSharedBoard } from "@/lib/shared-board";
import { DRAFT_YEAR, SITE_NAME } from "@/lib/site";
import SharedBoardView from "./SharedBoardView";

interface Props {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const board = readSharedBoard(code);
  // Endless addresses with near copies of each other are not for search engines.
  if (!board) return { title: "Big Board Not Found", robots: { index: false } };
  const title = `${DRAFT_YEAR} Big Board`;
  const [bold] = board.bold;
  const description = bold
    ? `${bold.player.name} at #${bold.place}, ${bold.gap} than the consensus. See the whole board, then make your own.`
    : `${board.players[0].name} at #1. See the whole board, then make your own.`;
  const socialTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    robots: { index: false },
    alternates: { canonical: "/" },
    // No images here: naming any would replace the preview picture in opengraph-image.tsx.
    openGraph: { title: socialTitle, description, type: "website", url: `/board/${code}`, siteName: SITE_NAME },
    twitter: { card: "summary_large_image", title: socialTitle, description },
  };
}

export default async function Page({ params }: Props) {
  const board = readSharedBoard((await params).code);
  if (!board) notFound();
  return <SharedBoardView board={board} day={formatMonthDay(board.day)} />;
}
