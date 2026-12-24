/**
 * Everything the player pages need, for the current class and every past one.
 * Server only: this loads the full data sets, so never import it from a client component.
 */
import type { HistoricalMatch } from "@/app/players/[slug]/PastDraftComparisons";
import type { PlayerStats } from "@/app/players/[slug]/SeasonStats";
import type { DraftResult, Prospect, ScoutingReport } from "@/types";
import { SPREAD } from "./board-trends";
import { getPlayerPercentiles, type ProfileData } from "./percentiles";
import { cardInfo, getSchoolColor } from "./prospect-cards";
import { DRAFT_YEAR } from "./site";
import { PROSPECTS as PROSPECTS_2026 } from "./classes/2026/prospects";
import { SCOUTING as REPORTS_2026 } from "./classes/2026/reports";
import { PROSPECTS as PROSPECTS_2027 } from "./classes/2027/prospects";
import { SCOUTING as REPORTS_2027 } from "./classes/2027/reports";
import headshots2026 from "./classes/2026/headshots.json";
import matches2026 from "./classes/2026/combine-matches.json";
import profiles2026 from "./classes/2026/profile.json";
import results2026 from "./classes/2026/draft-results.json";
import stats2026 from "./classes/2026/stats.json";
import headshots2027 from "./classes/2027/headshots.json";
import profiles2027 from "./classes/2027/profile.json";
import stats2027 from "./classes/2027/stats.json";

interface DraftClass {
  prospects: Prospect[];
  reports: Record<string, ScoutingReport>;
  stats: Record<string, PlayerStats>;
  profiles: Record<string, ProfileData>;
  headshots: Record<string, string>;
  /** The most similar past combine results. Empty until the combine has happened. */
  matches: Record<string, HistoricalMatch[]>;
  /** Where each player was drafted. Empty until the draft has happened. */
  results: Record<string, DraftResult>;
}

/** Newest first. A player who is in two classes gets the newer page. */
const CLASSES: DraftClass[] = [
  {
    prospects: PROSPECTS_2027,
    reports: REPORTS_2027,
    stats: stats2027 as unknown as Record<string, PlayerStats>,
    profiles: profiles2027,
    headshots: headshots2027,
    matches: {},
    results: {},
  },
  {
    prospects: PROSPECTS_2026,
    reports: REPORTS_2026,
    stats: stats2026 as unknown as Record<string, PlayerStats>,
    profiles: profiles2026,
    headshots: headshots2026,
    matches: matches2026 as unknown as Record<string, HistoricalMatch[]>,
    results: results2026,
  },
];

const PAGES = new Map<string, { prospect: Prospect; draftClass: DraftClass }>();
for (const draftClass of CLASSES) {
  for (const prospect of draftClass.prospects) {
    if (!PAGES.has(prospect.slug)) PAGES.set(prospect.slug, { prospect, draftClass });
  }
}

export const PLAYER_SLUGS = [...PAGES.keys()];

export function getPlayerPage(slug: string) {
  const page = PAGES.get(slug);
  if (!page) return null;
  const { prospect, draftClass } = page;
  const { id } = prospect;
  return {
    prospect,
    report: draftClass.reports[id] ?? null,
    stats: draftClass.stats[id] ?? null,
    percentiles: getPlayerPercentiles(prospect, draftClass.prospects, draftClass.stats, draftClass.profiles),
    matches: draftClass.matches[id] ?? [],
    headshot: draftClass.headshots[id] ?? null,
    result: draftClass.results[id] ?? null,
    card: cardInfo(prospect, draftClass.stats[id], draftClass.profiles[id]),
    school: getSchoolColor(prospect.school),
    /** Where the source boards have the player. Only kept for the current class. */
    spread: (prospect.draft_year === DRAFT_YEAR && SPREAD[id]) || null,
  };
}
