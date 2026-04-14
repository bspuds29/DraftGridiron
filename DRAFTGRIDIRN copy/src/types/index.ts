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
  round_projection?: RoundProjection;
  player_comp?: string;
  team_fits?: string[];
  trend?: Trend;
  headshot_url?: string;
  summary?: string;
  offensive_summary?: string;
  defensive_summary?: string;
  risk_factors?: string;
  slug?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProspectPercentile {
  id: string;
  prospect_id: string;
  metric_name: string;
  percentile_value: number;
  positional_context?: string;
}

export interface MockDraftPick {
  id: string;
  draft_year: number;
  pick_number: number;
  team_abbr: string;
  prospect_id: string;
  analyst: string;
  prospect?: Prospect;
}

export interface TeamNeed {
  id: string;
  team_abbr: string;
  team_name: string;
  pick_number: number;
  need_position: Position;
  need_tier: 1 | 2 | 3;
  draft_year: number;
}

export interface CollegeStat {
  id: string;
  prospect_id: string;
  season_year: number;
  games?: number;
  receptions?: number;
  rec_yards?: number;
  rec_tds?: number;
  rush_att?: number;
  rush_yards?: number;
  rush_tds?: number;
  completions?: number;
  pass_att?: number;
  pass_yards?: number;
  pass_tds?: number;
  interceptions?: number;
  tackles?: number;
  sacks?: number;
  tfl?: number;
  pass_def?: number;
  forced_fumbles?: number;
  interceptions_def?: number;
  pff_grade?: number;
  snap_count?: number;
  dominator_pct?: number;
}

export type SortField =
  | "overall_rank"
  | "composite_grade"
  | "ras_score"
  | "positional_rank"
  | "upside_grade";

export interface FilterState {
  positions: Position[];
  rounds: RoundProjection[];
  conferences: string[];
  gradeMin: number;
  gradeMax: number;
  heightMin: number;
  fortyMax: number;
  search: string;
  classYear: string;
  sortField: SortField;
  sortDir: "asc" | "desc";
}

export const POSITIONS: Position[] = [
  "QB", "RB", "WR", "TE", "OT", "IOL", "EDGE", "DL", "LB", "CB", "S",
];

export const CONFERENCES = [
  "SEC", "Big Ten", "ACC", "Big 12", "American", "MWC", "Sun Belt", "Ind",
];

export const ROUNDS: RoundProjection[] = ["R1", "R2", "R3", "R4-7", "UDFA"];
