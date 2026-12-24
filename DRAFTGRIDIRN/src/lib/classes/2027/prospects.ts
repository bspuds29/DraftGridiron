import type { Position, Prospect } from "@/types";
import { gradeFromRank, roundFromRank } from "@/lib/rank-grades";
import combine from "./combine.json";
import consensus from "./consensus.json";
import players from "./players.json";

type CombineResults = Pick<Prospect,
  "height_in" | "weight_lbs" | "forty_time" | "bench_press" | "vertical_in" | "broad_jump_in" | "three_cone" | "shuttle">;
type RosterInfo = { conference?: string; height_in?: number; weight_lbs?: number };

const COMBINE: Record<string, CombineResults> = combine.players;
const PLAYERS: Record<string, RosterInfo> = players;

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
    ...measured,
    height_in: measured?.height_in ?? roster?.height_in,
    weight_lbs: measured?.weight_lbs ?? roster?.weight_lbs,
    listed_size: !measured?.height_in,
  };
});

/** Where the ranking comes from, for the Big Board heading and its explainer. */
export const BOARD_SOURCES = { boards: consensus.sources.length, refreshed: consensus.refreshed, list: consensus.sources };
