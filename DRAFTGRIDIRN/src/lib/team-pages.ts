/**
 * What the team pages show: each team's picks, and players who fit its needs around those picks.
 * Server only: this loads the stats and photos of the whole class.
 */
import type { PlayerStats } from "@/app/players/[slug]/SeasonStats";
import type { Prospect } from "@/types";
import PICK_TRADES from "./classes/2027/pick-trades.json";
import { PROFILES, STATS } from "./college-stats";
import { HEADSHOTS } from "./headshots";
import { DRAFT_PICKS as ORDER, type TeamPick } from "./pick-values";
import type { ProfileData } from "./percentiles";
import { cardInfo, getSchoolColor } from "./prospect-cards";
import { whiteContrast } from "./utils";
import { SEED_PROSPECTS } from "./prospects-data";
import { TEAMS, teamSlug, type Team } from "./teams";

/** A team on the page that lists all of them. */
export interface TeamSummary extends Pick<Team, "abbr" | "name" | "division" | "color" | "critical"> {
  slug: string;
  /** Too light a color for white text. */
  light: boolean;
  first: TeamPick;
  picks: number;
}

function summarize(team: Team): TeamSummary {
  const { abbr, name, division, color, critical } = team;
  const picks = ORDER.filter((p) => p.owner === abbr);
  return { abbr, name, division, color, critical, slug: teamSlug(team), light: whiteContrast(color) < 3, first: picks[0], picks: picks.length };
}

export const getTeamSummaries = () => TEAMS.map(summarize);

/** Picks that get a row of players, and players in each row. */
const FIT_ROWS = 5;
const FIT_SIZE = 4;

/**
 * Players at positions the team needs who are ranked around the pick: from just before it
 * to a while after. The best one at each position comes first, so a row is not all one position.
 */
function playersAround(pick: number, team: Team, used: Set<string>): Prospect[] {
  const order = (p: Prospect) => p.overall_rank + (team.critical.includes(p.position) ? 0 : 2 + pick * 0.15);
  const pool = SEED_PROSPECTS
    .filter((p) => !used.has(p.id)
      && (team.critical.includes(p.position) || team.high.includes(p.position))
      && p.overall_rank >= pick * 0.9 && p.overall_rank <= pick * 1.5 + 6)
    .sort((a, b) => order(a) - order(b));
  const best = pool.filter((p, i) => pool.findIndex((other) => other.position === p.position) === i);
  const chosen = [...best, ...pool.filter((p) => !best.includes(p))].slice(0, FIT_SIZE);
  return chosen.sort((a, b) => a.overall_rank - b.overall_rank);
}

/** What the bar for the visitor's own team shows on the Big Board. */
export interface MyTeamInfo extends Pick<Team, "abbr" | "name" | "color" | "critical"> {
  slug: string;
  light: boolean;
  picks: number[];
  /** Players who fit the team's first pick. */
  fits: Pick<Prospect, "id" | "slug" | "name" | "position" | "overall_rank">[];
}

export const getMyTeamInfo = (): MyTeamInfo[] => TEAMS.map((team) => {
  const { abbr, name, color, critical, slug, light, first } = summarize(team);
  return {
    abbr, name, color, critical, slug, light,
    picks: ORDER.filter((p) => p.owner === abbr).map((p) => p.pick),
    fits: playersAround(first.pick, team, new Set()).slice(0, 3)
      .map(({ id, slug: player, name: who, position, overall_rank }) => ({ id, slug: player, name: who, position, overall_rank })),
  };
});

export function getTeamPage(slug: string) {
  const team = TEAMS.find((t) => teamSlug(t) === slug);
  if (!team) return null;
  const { abbr } = team;
  const picks = ORDER.filter((p) => p.owner === abbr);
  const stats = STATS as unknown as Record<string, PlayerStats>;
  const profiles: Record<string, ProfileData> = PROFILES;

  const used = new Set<string>();
  const fits = picks.slice(0, FIT_ROWS).map((pick) => {
    const players = playersAround(pick.pick, team, used);
    players.forEach((p) => used.add(p.id));
    return {
      pick,
      players: players.map((prospect) => ({
        prospect,
        photo: HEADSHOTS[prospect.id],
        info: cardInfo(prospect, stats[prospect.id], profiles[prospect.id]),
        school: getSchoolColor(prospect.school) ?? undefined,
      })),
    };
  }).filter(({ players }) => players.length);

  return {
    team,
    summary: summarize(team),
    picks,
    fits,
    /** This year's picks that other teams hold now. */
    tradedAway: ORDER.filter((p) => p.via === abbr && p.owner !== abbr),
    later: PICK_TRADES.future.filter((p) => p.to === abbr || p.from === abbr),
    rivals: TEAMS.filter((t) => t.division === team.division && t !== team).map(summarize),
  };
}
