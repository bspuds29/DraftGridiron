import type { PlayerStats } from "@/app/players/[slug]/SeasonStats";
import game from "./classes/2027/daily-game.json";
import { STATS } from "./college-stats";
import { cardInfo, getSchoolColor, type SchoolColor } from "./prospect-cards";
import { HEADSHOTS } from "./headshots";
import { SEED_PROSPECTS } from "./prospects-data";

/** What the browser needs about one of the game's players, beyond the board. */
export interface GamePlayer { season: string; color: SchoolColor | null }

/** The day the first player was up, then one player id per day. */
export const GAME_START = game.start;

/** The order, with a spare in place of anyone who has left the board or lost their photo. */
export function getGameDays(): string[] {
  const onBoard = new Set(SEED_PROSPECTS.filter((p) => HEADSHOTS[p.id]).map((p) => p.id));
  const spares = game.spares.filter((id) => onBoard.has(id));
  return game.players.map((id, day) => (onBoard.has(id) ? id : spares[day % spares.length]));
}

export function getGamePlayers(): Record<string, GamePlayer> {
  const stats = STATS as unknown as Record<string, PlayerStats>;
  const days = new Set(getGameDays());
  return Object.fromEntries(SEED_PROSPECTS.filter((p) => days.has(p.id)).map((p) => [p.id, {
    season: cardInfo(p, stats[p.id]).figures.map((figure) => figure.join(" ")).join(", "),
    color: getSchoolColor(p.school),
  }]));
}
