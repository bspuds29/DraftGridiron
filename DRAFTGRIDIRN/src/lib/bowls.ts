/** The bowl and playoff games left, with the players on our board in each. */
import type { Prospect } from "@/types";
import BOWLS from "./classes/2027/bowls.json";
import { SEED_PROSPECTS } from "./prospects-data";

export interface BowlGame {
  id: number;
  /** Kickoff, in UTC. */
  start: string;
  timeUnknown?: boolean;
  name: string;
  tv: string[];
  teams: { school: string; players: Pick<Prospect, "id" | "slug" | "name" | "position" | "overall_rank">[] }[];
}

/** Players counted when a game is called a good one to watch. */
export const TOP = 100;
export const SEASON_OVER = BOWLS.over;

/** One school's game, for a page about its players. */
export interface SchoolGame extends Pick<BowlGame, "start" | "timeUnknown" | "name" | "tv"> { opponent: string }

export const BOWL_GAMES: BowlGame[] = (BOWLS.games as (Omit<BowlGame, "teams"> & { teams: { school: string }[] })[]).map((game) => ({
  ...game,
  teams: game.teams.map(({ school }) => ({
    school,
    players: SEED_PROSPECTS
      .filter((p) => p.school === school)
      .sort((a, b) => a.overall_rank - b.overall_rank)
      .map(({ id, slug, name, position, overall_rank }) => ({ id, slug, name, position, overall_rank })),
  })),
}));

/** Every school's games left, first one first. */
export function getSchoolGames(): Record<string, SchoolGame[]> {
  const games: Record<string, SchoolGame[]> = {};
  for (const { start, timeUnknown, name, tv, teams } of [...BOWL_GAMES].sort((a, b) => a.start.localeCompare(b.start))) {
    teams.forEach(({ school }, i) => (games[school] ??= []).push({ start, timeUnknown, name, tv, opponent: teams[1 - i].school }));
  }
  return games;
}
