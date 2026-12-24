/**
 * A finished mock draft as the last part of a web address, and back. Nothing is stored anywhere:
 * the address holds every pick with its team, so later changes to the board or the pick order do
 * not change a draft that was already shared.
 *
 * In base 64, one character per 6 bits:
 *   version 1 | rounds 1 | day 2 | the person's teams 6 | draft grade 1 (0 = no grades)
 *   per round: number of picks 1, then 3 per pick (team, player)
 *   picks traded for in later rounds: how many 1, then 5 each (round and number 2, team and player 3)
 *   with grades: 1 for each of the person's picks
 */
import LINK_PLAYERS from "./classes/2027/link-players.json";
import { GRADES } from "./draft-grades";
import { TEAMS } from "./teams";

/** Stands for this format and the 2027 player list. A new class needs a new version. */
const VERSION = "1";
const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const DAY_ZERO = Date.UTC(2026, 0, 1);
const DAY_MS = 86_400_000;
const PLAYER_BITS = 13;
const NUMBER_BITS = 9;
const MAX_ROUNDS = 7;
/** Links hold a team's place in this list. */
const TEAM_ORDER = TEAMS.map((t) => t.abbr).sort();

export interface LinkPick {
  round: number;
  pick: number;
  teamAbbr: string;
  /** The player's slug. */
  player: string;
  grade?: string;
}

export interface LinkDraft {
  rounds: number;
  /** The day it was shared, such as "2026-12-24". */
  day: string;
  /** The teams the person picked for. */
  teams: string[];
  grade?: string;
  /** In order. Picks beyond `rounds` were traded for. */
  picks: LinkPick[];
}

/** Name, position and school of everyone a link can hold, also after they leave the board. */
export const LINK_PLAYER = new Map(LINK_PLAYERS.map(([slug, name, position, school]) => [slug, { name, position, school }]));

export function digits(value: number, length: number) {
  let text = "";
  for (let i = length - 1; i >= 0; i--) text += DIGITS[(value >> (6 * i)) & 63];
  return text;
}

export const dayDigits = (day: string) => digits(Math.round((Date.parse(day) - DAY_ZERO) / DAY_MS), 2);
export const dayFrom = (value: number) => new Date(DAY_ZERO + value * DAY_MS).toISOString().slice(0, 10);

/** Reads a code from left to right, and remembers when something in it cannot be right. */
export function readDigits(code: string, start: number) {
  const reader = {
    at: start,
    broken: false,
    read(length: number) {
      let value = 0;
      for (const end = reader.at + length; reader.at < end; reader.at++) {
        const digit = reader.at < code.length ? DIGITS.indexOf(code[reader.at]) : -1;
        if (digit < 0) reader.broken = true;
        value = (value << 6) | Math.max(0, digit);
      }
      return value;
    },
  };
  return reader;
}

/** Null if a player is not in the list, which only happens to a draft saved before links existed. */
export function encodeDraft({ rounds, day, teams, grade, picks }: LinkDraft): string | null {
  const place = new Map(LINK_PLAYERS.map(([slug], i) => [slug, i]));
  if (picks.some((p) => !place.has(p.player))) return null;
  const who = (p: LinkPick) => digits((TEAM_ORDER.indexOf(p.teamAbbr) << PLAYER_BITS) | place.get(p.player)!, 3);

  let code = VERSION + digits(rounds, 1) + dayDigits(day);
  for (let i = 0; i < 36; i += 6) {
    code += digits(TEAM_ORDER.slice(i, i + 6).reduce((bits, team, bit) => bits | (teams.includes(team) ? 1 << bit : 0), 0), 1);
  }
  code += digits(grade ? GRADES.indexOf(grade) + 1 : 0, 1);
  for (let round = 1; round <= rounds; round++) {
    const list = picks.filter((p) => p.round === round);
    code += digits(list.length, 1) + list.map(who).join("");
  }
  const extra = picks.filter((p) => p.round > rounds);
  code += digits(extra.length, 1) + extra.map((p) => digits((p.round << NUMBER_BITS) | p.pick, 2) + who(p)).join("");
  if (grade) code += picks.filter((p) => teams.includes(p.teamAbbr)).map((p) => digits(GRADES.indexOf(p.grade ?? "F"), 1)).join("");
  return code;
}

/** Null when the address is damaged, for example cut off by an app. */
export function decodeDraft(code: string): LinkDraft | null {
  if (code[0] !== VERSION) return null;
  const reader = readDigits(code, 1);
  const { read } = reader;
  const who = () => {
    const value = read(3);
    const player = LINK_PLAYERS[value & ((1 << PLAYER_BITS) - 1)]?.[0];
    if (!player) reader.broken = true;
    return { teamAbbr: TEAM_ORDER[value >> PLAYER_BITS], player: player ?? "" };
  };

  const rounds = read(1);
  if (rounds < 1 || rounds > MAX_ROUNDS) return null;
  const day = dayFrom(read(2));
  const teams: string[] = [];
  for (let i = 0; i < 36; i += 6) {
    const bits = read(1);
    teams.push(...TEAM_ORDER.slice(i, i + 6).filter((_, bit) => bits & (1 << bit)));
  }
  const gradeAt = read(1);
  const picks: LinkPick[] = [];
  for (let round = 1; round <= rounds; round++) {
    for (let left = read(1); left > 0 && !reader.broken; left--) picks.push({ round, pick: picks.length + 1, ...who() });
  }
  for (let left = read(1); left > 0 && !reader.broken; left--) {
    const value = read(2);
    picks.push({ round: value >> NUMBER_BITS, pick: value & ((1 << NUMBER_BITS) - 1), ...who() });
  }
  const grade = gradeAt ? GRADES[gradeAt - 1] : undefined;
  if (gradeAt) {
    for (const pick of picks.filter((p) => teams.includes(p.teamAbbr))) {
      pick.grade = GRADES[read(1)];
      if (!pick.grade) reader.broken = true;
    }
  }
  const whole = !reader.broken && reader.at === code.length && picks.length > 0 && (!gradeAt || grade);
  return whole ? { rounds, day, teams, grade, picks } : null;
}
