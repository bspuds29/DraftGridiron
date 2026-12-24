/**
 * The answers on the Analytics page. Everything is counted from the board, the season's stats,
 * the team needs and the final boards of past classes, so it changes by itself with every update.
 * Server only: this loads the stats, photos and past boards.
 */
import type { PlayerStats } from "@/app/players/[slug]/SeasonStats";
import type { Position, Prospect } from "@/types";
import consensus from "./classes/2027/consensus.json";
import { PROFILES, STATS } from "./college-stats";
import { HEADSHOTS } from "./headshots";
import { GROUP_NAMES, type ProfileData } from "./percentiles";
import { getSchoolColor, type SchoolColor } from "./prospect-cards";
import { SEED_PROSPECTS } from "./prospects-data";
import { HISTORICAL_BOARDS } from "./redraft-boards";
import { DRAFT_YEAR } from "./site";
import { TEAMS, teamSlug } from "./teams";

/** Players counted as the top of the class. */
export const TOP = 100;
const TOP_PLAYERS = SEED_PROSPECTS.slice(0, TOP);

const GROUPS: Position[] = ["QB", "RB", "WR", "TE", "OT", "IOL", "EDGE", "DL", "LB", "CB", "S"];

/** "Interior linemen" could be either side of the ball when it stands next to "defensive linemen". */
const groupName = (position: Position) => {
  const name = position === "IOL" ? "guards and centers" : GROUP_NAMES[position];
  return name[0].toUpperCase() + name.slice(1);
};

const at = (position: Position) => TOP_PLAYERS.filter((p) => p.position === position);

/** Some of the top players have not said yet whether they will enter the draft. */
export const UNDECIDED = consensus.prospects.slice(0, TOP).some((p) => !p.declared);

export interface Depth {
  position: Position;
  name: string;
  count: number;
  /** Average number in the top 100 of past classes. */
  usual: number;
  /** Beyond what any past class had. */
  record: "most" | "fewest" | null;
}

const PAST_YEARS = Object.keys(HISTORICAL_BOARDS).map(Number).filter((year) => year < DRAFT_YEAR);
export const PAST = { from: Math.min(...PAST_YEARS), to: Math.max(...PAST_YEARS) };

/** Every position, from the most above its usual number to the most below. */
export function getDepth(): Depth[] {
  return GROUPS.map((position): Depth => {
    const count = at(position).length;
    const past = PAST_YEARS.map((year) =>
      HISTORICAL_BOARDS[year].filter((p) => p.rank <= TOP && p.position === position).length);
    return {
      position,
      name: groupName(position),
      count,
      usual: past.reduce((a, b) => a + b, 0) / past.length,
      record: count > Math.max(...past) ? "most" : count < Math.min(...past) ? "fewest" : null,
    };
  }).sort((a, b) => (b.count - b.usual) - (a.count - a.usual));
}

export interface DropOff {
  position: Position;
  name: string;
  players: Prospect[];
  /** The longest wait between one player and the next. */
  gap: { after: Prospect; next: Prospect } | null;
}

export function getDropOffs(): DropOff[] {
  return GROUPS.map((position) => {
    const players = at(position);
    const gaps = players.slice(1).map((next, i) => ({ after: players[i], next }));
    const size = (g: { after: Prospect; next: Prospect }) => g.next.overall_rank - g.after.overall_rank;
    return { position, name: groupName(position), players, gap: gaps.sort((a, b) => size(b) - size(a))[0] ?? null };
  });
}

export interface Shortage {
  position: Position;
  name: string;
  players: number;
  teams: { abbr: string; name: string; slug: string }[];
}

/** Teams with the position among their biggest needs, against the players there are. Scarcest first. */
export function getShortages(): Shortage[] {
  return GROUPS.map((position) => ({
    position,
    name: groupName(position),
    players: at(position).length,
    teams: TEAMS.filter((t) => t.critical.includes(position)).map((t) => ({ abbr: t.abbr, name: t.name, slug: teamSlug(t) })),
  })).sort((a, b) => b.teams.length / Math.max(b.players, 1) - a.teams.length / Math.max(a.players, 1));
}

export interface Leader { prospect: Prospect; value: number }
export interface LeaderBoard {
  label: string;
  unit: string;
  leaders: Leader[];
  /** Others with the same number as the last one shown. */
  tied: number;
  photo?: string;
  school: SchoolColor | null;
}

export const SEASON = DRAFT_YEAR - 1;
const LEADERS = 6;
const DEFENSE: Position[] = ["EDGE", "DL", "LB", "CB", "S"];

/** A quarterback's interceptions are the ones they threw, so some stats only count for some positions. */
const CATEGORIES: { label: string; key: string; unit: string; positions?: Position[] }[] = [
  { label: "Passing", key: "yards", unit: "passing yards", positions: ["QB"] },
  { label: "Rushing", key: "rush_yds", unit: "rushing yards" },
  { label: "Receiving", key: "rec_yds", unit: "receiving yards" },
  { label: "Sacks", key: "sacks", unit: "sacks", positions: DEFENSE },
  { label: "Interceptions", key: "ints", unit: "interceptions", positions: DEFENSE },
  { label: "Tackles", key: "tackles", unit: "tackles", positions: DEFENSE },
];

export function getLeaderBoards(): LeaderBoard[] {
  const stats = STATS as unknown as Record<string, PlayerStats>;
  return CATEGORIES.flatMap(({ label, key, unit, positions }) => {
    const ranked = SEED_PROSPECTS.flatMap((prospect): Leader[] => {
      if (positions && !positions.includes(prospect.position)) return [];
      const line = stats[prospect.id]?.statsByYear[SEASON] as Record<string, unknown> | undefined;
      const value = line?.[key];
      return typeof value === "number" && value > 0 ? [{ prospect, value }] : [];
    }).sort((a, b) => b.value - a.value || a.prospect.overall_rank - b.prospect.overall_rank);
    const leaders = ranked.slice(0, LEADERS);
    if (!leaders.length) return [];
    const best = leaders[0].prospect;
    return [{
      label, unit, leaders,
      tied: ranked.slice(LEADERS).filter((l) => l.value === leaders[leaders.length - 1].value).length,
      photo: HEADSHOTS[best.id],
      school: getSchoolColor(best.school),
    }];
  });
}

const SCHOOLS = 8;

/** Schools with the most players in the top 100. A tie goes to the one with the best player. */
export function getSchools(): { school: string; players: Prospect[] }[] {
  return [...new Set(TOP_PLAYERS.map((p) => p.school))]
    .map((school) => ({ school, players: TOP_PLAYERS.filter((p) => p.school === school) }))
    .sort((a, b) => b.players.length - a.players.length || a.players[0].overall_rank - b.players[0].overall_rank)
    .slice(0, SCHOOLS);
}

export interface Recruits {
  /** Players by star rating as high school recruits, best first. */
  groups: { stars: number; count: number }[];
  unrated: number;
  /** The best players who had three stars or fewer. */
  overlooked: { prospect: Prospect; stars: number }[];
}

export function getRecruits(): Recruits {
  const profiles: Record<string, ProfileData> = PROFILES;
  const starsOf = (p: Prospect) => profiles[p.id]?.recruit?.stars;
  return {
    groups: [5, 4, 3, 2, 1]
      .map((stars) => ({ stars, count: TOP_PLAYERS.filter((p) => starsOf(p) === stars).length }))
      .filter((g) => g.count),
    unrated: TOP_PLAYERS.filter((p) => !starsOf(p)).length,
    overlooked: TOP_PLAYERS.flatMap((prospect) => {
      const stars = starsOf(prospect);
      return stars && stars <= 3 ? [{ prospect, stars }] : [];
    }).slice(0, 6),
  };
}

export interface DrillBoard { label: string; leaders: { prospect: Prospect; result: string }[] }

const inches = (v: number) => `${v}"`;
const seconds = (v: number) => `${v.toFixed(2)}s`;
const DRILLS: { label: string; key: "forty_time" | "vertical_in" | "broad_jump_in" | "three_cone" | "shuttle" | "bench_press"; show: (v: number) => string; lowerIsBetter?: boolean }[] = [
  { label: "40-yard dash", key: "forty_time", show: seconds, lowerIsBetter: true },
  { label: "Vertical", key: "vertical_in", show: inches },
  { label: "Broad jump", key: "broad_jump_in", show: (v) => `${Math.floor(v / 12)}'${v % 12}"` },
  { label: "Three-cone", key: "three_cone", show: seconds, lowerIsBetter: true },
  { label: "Shuttle", key: "shuttle", show: seconds, lowerIsBetter: true },
  { label: "Bench press", key: "bench_press", show: (v) => `${v} reps` },
];
const DRILL_LEADERS = 10;

/** The best combine results. Empty until the combine, and fills in by itself after it. */
export function getDrillBoards(): DrillBoard[] {
  return DRILLS.flatMap(({ label, key, show, lowerIsBetter }) => {
    const leaders = SEED_PROSPECTS
      .flatMap((prospect) => { const value = prospect[key]; return value ? [{ prospect, value }] : []; })
      .sort((a, b) => (lowerIsBetter ? a.value - b.value : b.value - a.value) || a.prospect.overall_rank - b.prospect.overall_rank)
      .slice(0, DRILL_LEADERS)
      .map(({ prospect, value }) => ({ prospect, result: show(value) }));
    return leaders.length ? [{ label, leaders }] : [];
  });
}
