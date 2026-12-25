import { STATS, PROFILES } from "@/lib/college-stats";
import { HEADSHOTS } from "@/lib/headshots";
import { pageMetadata } from "@/lib/metadata";
import type { ProfileData } from "@/lib/percentiles";
import { cardInfo, getSchoolColor } from "@/lib/prospect-cards";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import type { PlayerStats } from "../players/[slug]/SeasonStats";
import ThisOrThatClient from "./ThisOrThatClient";

export const metadata = pageMetadata({
  title: `This or That: Make Your ${DRAFT_YEAR} NFL Draft Big Board`,
  description:
    `Two ${DRAFT_YEAR} NFL Draft prospects at a time. Tap the one you'd take, and get your own big board after 30 picks.`,
  path: "/this-or-that",
  keywords: ["NFL Draft Game", `${DRAFT_YEAR} NFL Draft Big Board`, "Make Your Own NFL Draft Board", "Rank NFL Draft Prospects"],
});

/** Players in the game, and players on the board it makes. */
const POOL = 32;
const BOARD = 100;

export default function Page() {
  const board = [...SEED_PROSPECTS].sort((a, b) => a.overall_rank - b.overall_rank).slice(0, BOARD);
  const stats = STATS as unknown as Record<string, PlayerStats>;
  const profiles: Record<string, ProfileData> = PROFILES;
  return (
    <ThisOrThatClient
      players={board.slice(0, POOL).map((prospect) => ({
        prospect,
        photo: HEADSHOTS[prospect.id],
        info: cardInfo(prospect, stats[prospect.id], profiles[prospect.id]),
        school: getSchoolColor(prospect.school),
      }))}
      rest={board.slice(POOL).map(({ id, overall_rank }) => ({ id, overall_rank }))}
    />
  );
}
