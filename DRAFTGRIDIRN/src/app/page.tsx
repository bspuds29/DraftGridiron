import { pageMetadata } from "@/lib/metadata";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import { getMyTeamInfo } from "@/lib/team-pages";
import BigBoardClient from "./BigBoardClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Big Board`,
  description:
    `Explore all ${SEED_PROSPECTS.length} prospects in the ${DRAFT_YEAR} NFL Draft. Build custom big boards, drag to reorder, import/export CSV, and analyze advanced metrics.`,
  path: "/",
  keywords: [
    `${DRAFT_YEAR} NFL Draft Big Board`,
    "NFL Draft Rankings",
    `NFL Draft Prospects ${DRAFT_YEAR}`,
    "Draft Gridiron",
    "NFL Draft Analytics",
  ],
});

export default function Page() {
  return <BigBoardClient teams={getMyTeamInfo()} />;
}
