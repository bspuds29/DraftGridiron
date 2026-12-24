import { BOWL_GAMES, SEASON_OVER, TOP } from "@/lib/bowls";
import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import WatchClient from "./WatchClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Prospects to Watch in Bowl Games`,
  description:
    `Every bowl and playoff game left, with its time, its channel and the ${DRAFT_YEAR} NFL Draft prospects on both teams.`,
  path: "/watch",
  keywords: [
    `${DRAFT_YEAR} NFL Draft Prospects Bowl Games`,
    "Bowl Game Prospects to Watch",
    "College Football Playoff NFL Draft Prospects",
    "Bowl Games TV Schedule",
  ],
});

export default function Page() {
  return <WatchClient games={BOWL_GAMES} over={SEASON_OVER} top={TOP} />;
}
