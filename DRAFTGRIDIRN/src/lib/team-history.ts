/** What a team did in the last ten drafts. The numbers come from scripts/build-team-history.mjs. */
import type { Position } from "@/types";
import HISTORY from "./team-history.json";

type FirstRow = [year: number, pick: number, name: string, position: Position, school: string];
interface TeamRow { firsts: FirstRow[]; positions: Partial<Record<Position, number>>; up: number; down: number }

const ROWS = HISTORY.teams as unknown as Record<string, TeamRow>;
const TEAMS = Object.values(ROWS);
const SHOWN: Position[] = ["QB", "RB", "WR", "TE", "OT", "IOL", "EDGE", "DL", "LB", "CB", "S"];
const average = (value: (team: TeamRow) => number) => TEAMS.reduce((sum, team) => sum + value(team), 0) / TEAMS.length;

export interface PositionCount { position: Position; count: number; average: number }

export function getTeamHistory(abbr: string) {
  const { firsts, positions, up, down } = ROWS[abbr];
  const counts: PositionCount[] = SHOWN
    .map((position) => ({ position, count: positions[position] ?? 0, average: average((t) => t.positions[position] ?? 0) }))
    // Among equals, first the one they take more than others do.
    .sort((a, b) => b.count - a.count || a.average - b.average);
  const years = Array.from({ length: HISTORY.last - HISTORY.first + 1 }, (_, i) => HISTORY.last - i);
  return {
    first: HISTORY.first,
    last: HISTORY.last,
    rounds: HISTORY.rounds,
    /** Newest first. A year without picks means they had none in the first round. */
    years: years.map((year) => ({
      year,
      picks: firsts.filter(([y]) => y === year).map(([, pick, name, position, school]) => ({ pick, name, position, school })),
    })),
    counts,
    total: Object.values(positions).reduce((sum, n) => sum + n, 0),
    up,
    down,
    /** Every trade has one team moving up and one moving down, so this is the average of both. */
    averageMoves: average((t) => t.up),
  };
}
