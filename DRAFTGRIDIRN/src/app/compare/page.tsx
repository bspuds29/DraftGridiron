import { SPREAD } from "@/lib/board-trends";
import type { Range } from "@/lib/compare";
import { pageMetadata } from "@/lib/metadata";
import { getSchoolColors } from "@/lib/prospect-cards";
import { DRAFT_YEAR } from "@/lib/site";
import CompareClient from "./CompareClient";

export const metadata = pageMetadata({
  title: `Compare ${DRAFT_YEAR} NFL Draft Prospects`,
  description:
    `Put any ${DRAFT_YEAR} NFL Draft prospects side by side: board ranks, college stats, size and combine results. Tap a matchup or pick your own.`,
  path: "/compare",
  keywords: [
    "NFL Draft Prospect Comparison",
    "Compare NFL Draft Prospects",
    "NFL Draft Side By Side",
    `${DRAFT_YEAR} NFL Draft`,
  ],
});

export default function Page() {
  const ranges = Object.fromEntries(Object.entries(SPREAD).map(([id, { high, low }]): [string, Range] => [id, [high, low]]));
  return <CompareClient schools={getSchoolColors()} ranges={ranges} />;
}
