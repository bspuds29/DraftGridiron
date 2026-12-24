import { pageMetadata } from "@/lib/metadata";
import { getMovement, SPREAD } from "@/lib/board-trends";
import { DRAFT_YEAR } from "@/lib/site";
import TrendsClient from "./TrendsClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Risers and Fallers`,
  description:
    `Who is moving up and down the ${DRAFT_YEAR} NFL Draft big board, and which prospects the public big boards disagree on most.`,
  path: "/trends",
  keywords: [
    `${DRAFT_YEAR} NFL Draft Risers`,
    `${DRAFT_YEAR} NFL Draft Fallers`,
    "NFL Draft Stock Up Stock Down",
    "NFL Draft Big Board Comparison",
  ],
});

export default function Page() {
  return <TrendsClient movement={getMovement()} spread={SPREAD} />;
}
