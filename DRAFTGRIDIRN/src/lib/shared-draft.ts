import { LINK_PLAYER, decodeDraft } from "./mock-link";
import { SEED_PROSPECTS } from "./prospects-data";
import { DRAFT_YEAR } from "./site";
import { splitTeamName, TEAMS, type Team } from "./teams";
import type { Position, Prospect } from "@/types";

/** Only what a pick shows, so a long draft stays a small page. */
export type SharedPlayer = Pick<Prospect, "id" | "slug" | "name" | "position" | "school" | "overall_rank" | "composite_grade">;

export interface SharedPick {
  round: number;
  pick: number;
  teamAbbr: string;
  /** Rank 0 means the player has left the board since. */
  prospect: SharedPlayer;
  grade?: string;
}

export interface SharedDraft {
  rounds: number;
  day: string;
  teams: string[];
  /** Set when the draft was made for one team. */
  team?: Team;
  grade?: string;
  picks: SharedPick[];
  title: string;
}

const BOARD = new Map(SEED_PROSPECTS.map((p) => [p.id, p]));

export function sharedPlayer(slug: string): SharedPlayer {
  const now = BOARD.get(slug);
  if (now) {
    const { id, name, position, school, overall_rank, composite_grade } = now;
    return { id, slug, name, position, school, overall_rank, composite_grade };
  }
  const { name, position, school } = LINK_PLAYER.get(slug)!;
  return { id: slug, slug, name, position: position as Position, school, overall_rank: 0, composite_grade: 0 };
}

export function readSharedDraft(code: string): SharedDraft | null {
  const draft = decodeDraft(code);
  if (!draft) return null;
  const team = draft.teams.length === 1 ? TEAMS.find((t) => t.abbr === draft.teams[0]) : undefined;
  return {
    ...draft,
    team,
    title: team ? `${splitTeamName(team.name)[1]} mock draft` : `${DRAFT_YEAR} mock draft`,
    picks: draft.picks.map(({ player, ...pick }) => ({ ...pick, prospect: sharedPlayer(player) })),
  };
}
