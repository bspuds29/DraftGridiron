import { getCollegeSummaries } from "@/lib/colleges";
import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import CollegesClient from "./CollegesClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Prospects by College`,
  description:
    `Every college with a player on our ${DRAFT_YEAR} NFL Draft big board: how many prospects each has, its best one, and its picks in the last 10 drafts.`,
  path: "/colleges",
  keywords: [`${DRAFT_YEAR} NFL Draft Prospects by School`, `NFL Draft Prospects by College`, `Colleges with the Most NFL Draft Picks`],
});

export default function Page() {
  return <CollegesClient colleges={getCollegeSummaries()} />;
}
