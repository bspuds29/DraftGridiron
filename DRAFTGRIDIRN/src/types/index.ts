export type Position =
  | "QB"
  | "WR"
  | "TE"
  | "OT"
  | "IOL"
  | "EDGE"
  | "DL"
  | "LB"
  | "CB"
  | "S"
  | "RB"
  | "P"
  | "K"
  | "LS";

export type Trend = "up" | "dn" | "--";

export type RoundProjection = "R1" | "R2" | "R3" | "R4-7" | "UDFA";

/** declared: announced it. senior: out of college years, so in the draft without declaring. open: nothing announced. */
export type EntryStatus = "declared" | "senior" | "open";

export interface ScoutingReport {
  summary: string;
  offensive_summary?: string;
  defensive_summary?: string;
  risk_factors: string;
}

export interface DraftResult {
  round: number;
  pick: number;
  team: string;
}

export interface Prospect {
  id: string;
  name: string;
  position: Position;
  school: string;
  conference?: string;
  class_year?: string;
  draft_year?: number;
  height_in?: number;
  weight_lbs?: number;
  /** Height and weight are the school's listing, not a combine measurement. */
  listed_size?: boolean;
  forty_time?: number;
  vertical_in?: number;
  broad_jump_in?: number;
  three_cone?: number;
  shuttle?: number;
  wingspan_in?: number;
  hand_size_in?: number;
  ras_score?: number;
  bench_press?: number;
  ten_yard?: number;
  arm_length_raw?: number;
  hand_size_raw?: number;
  wingspan_raw?: number;
  composite_grade: number;
  upside_grade?: number;
  floor_grade?: number;
  pff_grade?: number;
  overall_rank: number;
  positional_rank?: number;
  /** Why the player missed the last season, with the report it comes from. */
  absence?: { text: string; source: string; url: string };
  /** Where the player stands on entering the draft. Unset for past classes. */
  entry?: { status: EntryStatus; date?: string };
  /** How many of the source boards list the player. */
  boards?: number;
  round_projection?: RoundProjection;
  player_comp?: string;
  team_fits?: string[];
  trend?: Trend;
  headshot_url?: string;
  slug: string;
  created_at?: string;
  updated_at?: string;
}

export type SortField =
  | "overall_rank"
  | "composite_grade"
  | "ras_score"
  | "positional_rank"
  | "upside_grade";

export const POSITIONS: Position[] = [
  "QB", "RB", "WR", "TE", "OT", "IOL", "EDGE", "DL", "LB", "CB", "S",
];

export const OFFENSE_POSITIONS: Position[] = ["QB", "RB", "WR", "TE", "OT", "IOL"];
export const DEFENSE_POSITIONS: Position[] = ["EDGE", "DL", "LB", "CB", "S"];
export const SPECIAL_POSITIONS: Position[] = ["K", "P"];
