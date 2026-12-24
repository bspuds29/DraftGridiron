import type { Position, Prospect } from "@/types";
import { gradeFromRank, roundFromRank } from "@/lib/rank-grades";
import combine from "./combine.json";
import consensus from "./consensus.json";
import players from "./players.json";

type CombineResults = Pick<Prospect,
  "height_in" | "weight_lbs" | "forty_time" | "bench_press" | "vertical_in" | "broad_jump_in" | "three_cone" | "shuttle">;
type RosterInfo = { conference?: string; height_in?: number; weight_lbs?: number; final_season?: boolean };
type Entry = { declared?: string; invited?: boolean };

const COMBINE: Record<string, CombineResults> = combine.players;
const PLAYERS: Record<string, RosterInfo> = players;

/** Players who missed the whole 2026 season for a reason their page should explain. */
const ABSENCES: Record<string, Prospect["absence"]> = {
  "brendan-sorsby": {
    text: "Did not play in 2026. After he moved from Cincinnati to Texas Tech, the NCAA ruled him ineligible for betting on sports. The NFL has confirmed he can be drafted in 2027.",
    source: "NFL.com",
    url: "https://www.nfl.com/news/nfl-network-qb-brendan-sorsby-will-sit-out-2026-be-eligible-for-2027-nfl-draft",
  },
};

/** A senior in an all-star game has no need to declare, and neither does anyone after a fifth season. */
function entryOf({ declared, invited }: Entry, roster?: RosterInfo): Prospect["entry"] {
  if (declared) return { status: "declared", date: declared };
  return { status: invited || roster?.final_season ? "senior" : "open" };
}

const positionCount: Partial<Record<Position, number>> = {};

/**
 * The consensus board, best first. Ranks move every day, so the id is the slug: notes,
 * saved boards, stats and photos stay with the player. Height and weight are the
 * school's listing until the player is measured at the combine.
 */
export const PROSPECTS: Prospect[] = consensus.prospects.map(({ rank, slug, name, school, ...rest }) => {
  const position = rest.position as Position;
  const roster = PLAYERS[slug];
  const measured = COMBINE[slug];
  return {
    id: slug,
    slug,
    draft_year: 2027,
    overall_rank: rank,
    name,
    position,
    school,
    conference: roster?.conference,
    composite_grade: gradeFromRank(rank),
    floor_grade: Math.max(40, gradeFromRank(rank) - 8),
    boards: rest.boards,
    positional_rank: (positionCount[position] = (positionCount[position] ?? 0) + 1),
    round_projection: roundFromRank(rank),
    trend: "--",
    absence: ABSENCES[slug],
    entry: entryOf(rest, roster),
    ...measured,
    height_in: measured?.height_in ?? roster?.height_in,
    weight_lbs: measured?.weight_lbs ?? roster?.weight_lbs,
    listed_size: !measured?.height_in,
  };
});

/** Where the ranking comes from, for the Big Board heading and its explainer. */
export const BOARD_SOURCES = { boards: consensus.sources.length, refreshed: consensus.refreshed, list: consensus.sources };

/** Shown where combine results will go. Null, and so gone, as soon as any have loaded. */
export const COMBINE_NOTE = Object.keys(COMBINE).length ? null : "Combine data will appear after the combine.";
