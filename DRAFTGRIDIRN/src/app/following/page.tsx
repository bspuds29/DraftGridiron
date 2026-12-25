import { getMovement } from "@/lib/board-trends";
import { getSchoolGames, SEASON_OVER } from "@/lib/bowls";
import { RETURNING } from "@/lib/declarations";
import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import FollowingClient from "./FollowingClient";

export const metadata = pageMetadata({
  title: `Follow ${DRAFT_YEAR} NFL Draft Prospects`,
  description:
    `Star the ${DRAFT_YEAR} NFL Draft prospects you like and keep up with them in one place: their next game, whether they have declared, and their moves on the big board.`,
  path: "/following",
  keywords: [`${DRAFT_YEAR} NFL Draft Prospects`, "NFL Draft Watch List", "Track NFL Draft Prospects"],
});

export default function Page() {
  return <FollowingClient games={getSchoolGames()} seasonOver={SEASON_OVER} movement={getMovement()} returning={RETURNING} />;
}
