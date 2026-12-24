import history from "./classes/2027/history.json";
import spread from "./classes/2027/spread.json";

/** One update of the board, written by scripts/refresh-class.mjs. `order` lists player ids, best first. */
export interface BoardUpdate {
  date: string;
  sources: string[];
  order: string[];
}

export interface Movement {
  from: string;
  to: string;
  /** Rank in the earlier update by player id. Someone who was not on the board then is missing. */
  before: Record<string, number>;
}

/** Where the boards have a player, at best and at worst. */
export interface Spread {
  high: number;
  highOn: string[];
  low: number;
  lowOn: string[];
}

const DAY = 86_400_000;
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY;

/**
 * Compares the latest update with the one from about a week before. Only updates built
 * from the same boards count: adding or losing a board moves hundreds of players although
 * nobody changed their mind about them.
 */
export function findMovement(updates: BoardUpdate[]): Movement | null {
  const latest = updates.at(-1);
  if (!latest) return null;
  const comparable = updates.slice(0, -1).filter((u) =>
    u.sources.join() === latest.sources.join() && daysBetween(u.date, latest.date) <= 35);
  const offWeek = (u: BoardUpdate) => Math.abs(daysBetween(u.date, latest.date) - 7);
  const earlier = comparable.sort((a, b) => offWeek(a) - offWeek(b))[0];
  return earlier ? {
    from: earlier.date,
    to: latest.date,
    before: Object.fromEntries(earlier.order.map((id, i) => [id, i + 1])),
  } : null;
}

export const getMovement = () => findMovement(history.entries);
export const SPREAD: Record<string, Spread> = spread;
