import * as analytics from "@/lib/analytics";
import { pageMetadata } from "@/lib/metadata";
import { COMBINE_NOTE } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import AnalyticsClient from "./AnalyticsClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Class Analytics`,
  description:
    `Which positions are deepest in the ${DRAFT_YEAR} NFL Draft, where the talent drops off, which needs outnumber the players, and who led the class in every big stat.`,
  path: "/analytics",
  keywords: [
    `NFL Draft Analytics ${DRAFT_YEAR}`,
    `Deepest Positions ${DRAFT_YEAR} NFL Draft`,
    "NFL Draft Class Analysis",
    `NFL Combine Leaders ${DRAFT_YEAR}`,
  ],
});

export default function Page() {
  return (
    <AnalyticsClient
      top={analytics.TOP}
      season={analytics.SEASON}
      past={analytics.PAST}
      undecided={analytics.UNDECIDED}
      depth={analytics.getDepth()}
      dropOffs={analytics.getDropOffs()}
      shortages={analytics.getShortages()}
      leaderBoards={analytics.getLeaderBoards()}
      schools={analytics.getSchools()}
      recruits={analytics.getRecruits()}
      drillBoards={analytics.getDrillBoards()}
      combineNote={COMBINE_NOTE}
    />
  );
}
