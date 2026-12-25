/**
 * What the college pages show: players in this class, games left and past drafts.
 * Server only: this loads the stats and photos of the whole class.
 */
import type { PlayerStats } from "@/app/players/[slug]/SeasonStats";
import type { Position, Prospect } from "@/types";
import { getSchoolGames } from "./bowls";
import HISTORY from "./college-history.json";
import { COLLEGE_LOGO_IDS, getCollegeLogo } from "./college-logos";
import { PROFILES, STATS } from "./college-stats";
import { RETURNING } from "./declarations";
import { HEADSHOTS } from "./headshots";
import type { ProfileData } from "./percentiles";
import { cardInfo, getSchoolColor } from "./prospect-cards";
import { SEED_PROSPECTS } from "./prospects-data";

type FirstRow = [year: number, pick: number, name: string, position: Position, team: string];
interface Past { drafted: number[]; firsts: FirstRow[] }

const PAST = HISTORY.colleges as unknown as Record<string, Past>;
const drafted = (name: string) => PAST[name]?.drafted.reduce((sum, n) => sum + n, 0) ?? 0;

/** What people also call them, for the search box. */
const NICKNAMES: Record<string, string> = { Mississippi: "Ole Miss", Pittsburgh: "Pitt", California: "Cal", "NC State": "North Carolina State", "Miami (FL)": "Miami Florida" };
const CONFERENCES: Record<string, string> = {
  "Ind.": "Independent", AAC: "American", CUSA: "Conference USA", MWC: "Mountain West", MVFC: "Missouri Valley", UAC: "United Athletic",
};

const PLAYERS = Map.groupBy(SEED_PROSPECTS, (p) => p.school);
const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9 -]/g, "").replaceAll(" ", "-");

/** Every college with a player in this class, and every one with a past pick and a logo. */
const NAMES = new Map([...new Set([...PLAYERS.keys(), ...Object.keys(PAST).filter((name) => COLLEGE_LOGO_IDS[name])])]
  .map((name) => [slugOf(name), name]));

export const COLLEGE_SLUGS = [...NAMES.keys()];

/** The address of a college's page, or null for one without a page. */
export const collegePath = (name: string) => (NAMES.get(slugOf(name)) === name ? `/colleges/${slugOf(name)}` : null);

export interface CollegeSummary {
  name: string;
  slug: string;
  nickname?: string;
  conference: string | null;
  logo: string | null;
  color?: string;
  /** Too light a color for white text. */
  light: boolean;
  players: number;
  best: Pick<Prospect, "name" | "overall_rank"> | null;
}

function summarize(name: string): CollegeSummary {
  const players = PLAYERS.get(name) ?? [];
  const conference = players.find((p) => p.conference)?.conference;
  const school = getSchoolColor(name);
  const best = players[0];
  return {
    name, slug: slugOf(name), nickname: NICKNAMES[name],
    conference: conference ? CONFERENCES[conference] ?? conference : null,
    logo: getCollegeLogo(name, 200),
    color: school?.color, light: school?.light ?? false,
    players: players.length,
    best: best ? { name: best.name, overall_rank: best.overall_rank } : null,
  };
}

/** Colleges with players in this class, most players first. */
const SUMMARIES = [...PLAYERS.keys()].map(summarize)
  .sort((a, b) => b.players - a.players || a.best!.overall_rank - b.best!.overall_rank);
export const getCollegeSummaries = () => SUMMARIES;

/** Colleges shown from the same conference. */
const NEIGHBORS = 6;

export function getCollegePage(slug: string) {
  const name = NAMES.get(slug);
  if (!name) return null;
  const summary = summarize(name);
  const stats = STATS as unknown as Record<string, PlayerStats>;
  const profiles: Record<string, ProfileData> = PROFILES;
  const total = drafted(name);
  const past = PAST[name];

  return {
    summary,
    players: (PLAYERS.get(name) ?? []).map((prospect) => ({
      prospect,
      photo: HEADSHOTS[prospect.id],
      info: cardInfo(prospect, stats[prospect.id], profiles[prospect.id]),
      school: getSchoolColor(name) ?? undefined,
    })),
    returning: RETURNING.filter((p) => p.school === name),
    games: (getSchoolGames()[name] ?? []).map((game) => ({ ...game, opponentPath: collegePath(game.opponent) })),
    history: {
      first: HISTORY.first,
      last: HISTORY.last,
      total,
      /** 1 for the college with the most picks. */
      place: Object.keys(PAST).filter((other) => drafted(other) > total).length + 1,
      /** Newest first. */
      years: (past?.drafted ?? []).map((count, i) => ({ year: HISTORY.last - i, count })),
      firsts: (past?.firsts ?? []).map(([year, pick, player, position, team]) => ({ year, pick, name: player, position, team })),
    },
    neighbors: summary.conference && summary.conference !== "Independent"
      ? SUMMARIES.filter((c) => c.conference === summary.conference && c.name !== name).slice(0, NEIGHBORS)
      : [],
  };
}
