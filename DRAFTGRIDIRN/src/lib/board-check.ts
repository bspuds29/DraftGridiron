/**
 * How our last board compares with the real draft. Server only: it loads the whole past class.
 * The board is the one that was on the site on April 13, 2026, and has not been changed since.
 */
import type { DraftResult, Position } from "@/types";
import headshots from "./classes/2026/headshots.json";
import results from "./classes/2026/draft-results.json";
import { PROSPECTS } from "./classes/2026/prospects";
import pastBoards from "./past-boards.json";
import { GROUP_NAMES } from "./percentiles";

export const BOARD_YEAR = 2026;
export const TOP = 100;
/** Picks in a round. A player who went this close to their rank went about a round away, or less. */
export const ROUND = 32;
/** A typical miss from only a few players says little about a position. */
const MIN_AT_POSITION = 8;
const LISTED = 6;

export interface Checked {
  id: string;
  slug: string;
  name: string;
  position: Position;
  school: string;
  photo: string | null;
  rank: number;
  pick: number;
  round: number;
  team: string;
}

const RESULTS: Record<string, DraftResult> = results;
const PHOTOS: Record<string, string> = headshots;

const DRAFTED: Checked[] = PROSPECTS.flatMap((p) => {
  const result = RESULTS[p.id];
  if (!result) return [];
  const { id, slug, name, position, school, overall_rank: rank } = p;
  return [{ id, slug, name, position, school, photo: PHOTOS[id] ?? null, rank, ...result }];
});

export const miss = (p: Checked) => Math.abs(p.pick - p.rank);

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function getBoardCheck() {
  const top = DRAFTED.filter((p) => p.rank <= TOP);
  const early = DRAFTED.filter((p) => p.pick <= TOP);
  const count = (players: Checked[], position: Position) => players.filter((p) => p.position === position).length;
  const positions = [...new Set([...top, ...early].map((p) => p.position))];

  return {
    top,
    undrafted: TOP - top.length,
    close: top.filter((p) => miss(p) <= ROUND).length,
    /** We had them much higher than teams did. */
    tooHigh: [...top].sort((a, b) => (b.pick - b.rank) - (a.pick - a.rank)).slice(0, LISTED),
    /** Teams took them much earlier than we had them. */
    tooLow: [...early].sort((a, b) => (b.rank - b.pick) - (a.rank - a.pick)).slice(0, LISTED),
    positions: positions
      .filter((position) => count(top, position) >= MIN_AT_POSITION)
      .map((position) => {
        const players = top.filter((p) => p.position === position);
        return { position, name: GROUP_NAMES[position], players: players.length, miss: median(players.map(miss)) };
      })
      .sort((a, b) => a.miss - b.miss),
    demand: positions
      .map((position) => ({ position, name: GROUP_NAMES[position], ours: count(top, position), theirs: count(early, position) }))
      .sort((a, b) => Math.abs(b.theirs - b.ours) - Math.abs(a.theirs - a.ours)),
    years: pastBoards,
  };
}

export type BoardCheck = ReturnType<typeof getBoardCheck>;
