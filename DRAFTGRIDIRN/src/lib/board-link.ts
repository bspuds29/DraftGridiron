/**
 * Somebody's own big board as the last part of a web address, and back. Like a mock draft link,
 * the address holds everything, so later changes to our board do not change a shared one.
 *
 * In base 64, one character per 6 bits:
 *   version 1 | day 2 | players on the board 2 | boldest picks: how many 1, then 4 each (place 2, our rank 2)
 *   players in the link: how many 2, then 2 each
 */
import LINK_PLAYERS from "./classes/2027/link-players.json";
import { dayDigits, dayFrom, digits, readDigits } from "./mock-link";

/** Stands for this format and the 2027 player list. A new class needs a new version. */
const VERSION = "1";
/** A link always holds this many, or the whole board if it is shorter. */
const MIN_PLAYERS = 100;
const MAX_BOLD = 6;

interface Ranked { id: string; overall_rank: number }

export interface BoldPick {
  place: number;
  /** Where our board had the player on the day it was shared. */
  consensus: number;
}

export interface LinkBoard {
  day: string;
  /** How many players the person ranked. */
  total: number;
  /** The players' slugs, best first. Shorter than `total` when the rest was left in our order. */
  players: string[];
  bold: BoldPick[];
}

/** Moving a player from 23rd to 3rd says more than moving one from 423rd to 403rd. */
const boldness = ({ place, consensus }: BoldPick) => Math.abs(Math.log2((consensus + 8) / (place + 8)));

/** The picks furthest from our board, boldest first. */
export function boldest(board: Ranked[]): BoldPick[] {
  return board
    .map((p, i) => ({ place: i + 1, consensus: p.overall_rank }))
    .filter((p) => Math.abs(p.place - p.consensus) >= 3 && boldness(p) >= 0.2)
    .sort((a, b) => boldness(b) - boldness(a))
    .slice(0, MAX_BOLD);
}

/** Null if a player is not in the list yet. */
export function encodeBoard(board: Ranked[], day: string): string | null {
  // Everyone after the last player who is out of our order can be left out.
  let used = board.length;
  while (used > MIN_PLAYERS && board[used - 1].overall_rank > board[used - 2].overall_rank && board[used - 1].overall_rank === used) used--;
  const place = new Map(LINK_PLAYERS.map(([slug], i) => [slug, i]));
  const players = board.slice(0, used).map((p) => place.get(p.id));
  if (!players.length || players.includes(undefined)) return null;
  const bold = boldest(board);
  return VERSION + dayDigits(day) + digits(board.length, 2)
    + digits(bold.length, 1) + bold.map((p) => digits(p.place, 2) + digits(p.consensus, 2)).join("")
    + digits(used, 2) + players.map((p) => digits(p!, 2)).join("");
}

/** Null when the address is damaged, for example cut off by an app. */
export function decodeBoard(code: string): LinkBoard | null {
  if (code[0] !== VERSION) return null;
  const reader = readDigits(code, 1);
  const { read } = reader;
  const day = dayFrom(read(2));
  const total = read(2);
  const bold: BoldPick[] = [];
  for (let left = read(1); left > 0 && !reader.broken; left--) bold.push({ place: read(2), consensus: read(2) });
  const used = read(2);
  const players: string[] = [];
  for (let left = used; left > 0 && !reader.broken; left--) {
    const player = LINK_PLAYERS[read(2)]?.[0];
    if (player) players.push(player);
    else reader.broken = true;
  }
  const whole = !reader.broken && reader.at === code.length && used > 0 && used <= total
    && new Set(players).size === used && bold.every((p) => p.place >= 1 && p.place <= used && p.consensus >= 1);
  return whole ? { day, total, players, bold } : null;
}
