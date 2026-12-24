/** What the Compare page lines up, and the matchups it suggests. */
import type { PlayerStats } from "@/app/players/[slug]/SeasonStats";
import type { Position, Prospect, RoundProjection } from "@/types";
import { GROUP_NAMES, type Percentile } from "./percentiles";
import { SEED_PROSPECTS } from "./prospects-data";
import { DRAFT_YEAR } from "./site";
import { formatBroadJump, formatForty, formatHeight, formatMeasurement, formatRAS } from "./utils";

export const MAX_PLAYERS = 5;

export interface Row {
  label: string;
  /** Ready to show, one per player. Null where there is no number. */
  values: (string | null)[];
  /** Which players have the better number. Empty when better means nothing or everyone is level. */
  best: number[];
  /** The values are out of 100 and get a bar. */
  bars?: number[];
}

type Better = "more" | "less" | "neither";

function row(label: string, numbers: (number | null | undefined)[], show: (v: number, i: number) => string, better: Better = "more"): Row[] {
  const known = numbers.filter((v) => v != null);
  if (!known.length) return [];
  const top = better === "less" ? Math.min(...known) : Math.max(...known);
  const settled = better === "neither" || known.length < 2 || known.every((v) => v === top);
  return [{
    label,
    values: numbers.map((v, i) => (v == null ? null : show(v, i))),
    best: settled ? [] : numbers.flatMap((v, i) => (v === top ? [i] : [])),
  }];
}

const ROUNDS: Record<RoundProjection, string> = { R1: "1", R2: "2", R3: "3", "R4-7": "4 to 7", UDFA: "Undrafted" };

/** Where the boards have a player, best and worst. */
export type Range = [high: number, low: number];

export function boardRows(players: Prospect[], ranges: Record<string, Range>): Row[] {
  const samePosition = players.every((p) => p.position === players[0].position);
  return [
    ...row("Overall rank", players.map((p) => p.overall_rank), (v) => `#${v}`, "less"),
    ...(samePosition ? row(`Among ${GROUP_NAMES[players[0].position]}`, players.map((p) => p.positional_rank), (v) => `#${v}`, "less") : []),
    ...row("Highest on a board", players.map((p) => ranges[p.id]?.[0]), (v) => `#${v}`, "less"),
    ...row("Lowest on a board", players.map((p) => ranges[p.id]?.[1]), (v) => `#${v}`, "less"),
    ...row("Projected round", players.map((p) => p.overall_rank), (_, i) => ROUNDS[players[i].round_projection ?? "UDFA"], "neither"),
    ...row("Height", players.map((p) => p.height_in), formatHeight, "neither"),
    ...row("Weight", players.map((p) => p.weight_lbs), (v) => `${v} lbs`, "neither"),
  ];
}

const whole = (v: number) => v.toLocaleString("en-US");
const decimal = (v: number) => v.toFixed(1);
const percent = (v: number) => `${(v * 100).toFixed(1)}%`;

type Stat = [key: string, label: string, show?: (v: number) => string, better?: Better];

const RUSHING: Stat[] = [["carries", "Carries", whole, "neither"], ["rush_yds", "Rush yards"], ["rush_avg", "Yards per carry", decimal], ["rush_tds", "Rush TDs"]];
const RECEIVING: Stat[] = [["receptions", "Catches"], ["rec_yds", "Receiving yards"], ["rec_avg", "Yards per catch", decimal], ["rec_tds", "Receiving TDs"]];
const DEFENSE: Stat[] = [
  ["tackles", "Tackles"], ["tfl", "Tackles for loss"], ["sacks", "Sacks"], ["ints", "Interceptions"], ["pbu", "Passes broken up"],
  ["qb_hurries", "QB hurries"],
];
const KINDS: [Position[], Stat[]][] = [
  [["QB"], [
    ["yards", "Pass yards"], ["tds", "Pass TDs"], ["ints", "Interceptions", whole, "less"], ["pct", "Completions", percent],
    ["ypa", "Yards per attempt", decimal], ["rush_yds", "Rush yards"], ["rush_tds", "Rush TDs"],
  ]],
  [["WR", "TE"], RECEIVING],
  [["RB", "WR", "TE"], [...RUSHING, ...RECEIVING]],
  [["EDGE", "DL", "LB", "CB", "S"], DEFENSE],
  [["K"], [["fgm", "Field goals made"], ["fga", "Field goals tried", whole, "neither"], ["fg_pct", "Field goal %", percent], ["long", "Longest"]]],
  [["P"], [["punts", "Punts", whole, "neither"], ["avg", "Yards per punt", decimal], ["long", "Longest"], ["inside_20", "Inside the 20"]]],
];

/** Last season's stats, and a sentence for whoever has none. */
export function statRows(players: Prospect[], stats: Record<string, PlayerStats>): { rows: Row[]; note?: string } {
  const season = DRAFT_YEAR - 1;
  const kind = KINDS.find(([positions]) => players.every((p) => positions.includes(p.position)));
  if (!kind) {
    const blockers = players.filter((p) => p.position === "OT" || p.position === "IOL" || p.position === "LS");
    return {
      rows: [],
      note: blockers.length
        ? `Colleges don't publish individual stats for ${GROUP_NAMES[blockers[0].position]}.`
        : "These positions don't share any stats.",
    };
  }
  const lines = players.map((p) => stats[p.id]?.statsByYear[season]);
  const rows = kind[1].flatMap(([key, label, show = whole, better]) => {
    const numbers = lines.map((line) => (typeof line?.[key] === "number" ? line[key] : null));
    // Some schools do not record hurries, and theirs come through as zero.
    return row(label, key === "qb_hurries" ? numbers.map((v) => v || null) : numbers, show, better);
  });
  const without = players.filter((_, i) => !lines[i]).map((p) => p.name);
  return {
    rows,
    note: without.length ? `No ${season} stats recorded for ${new Intl.ListFormat("en-US", { type: "disjunction" }).format(without)}.` : undefined,
  };
}

/** Each part of the player pages' graph, for everyone side by side. */
export function profileRows(profiles: Percentile[][]): Row[] {
  return ["Production", "Efficiency", "Competition", "Recruiting", "Athleticism"].flatMap((label) => {
    const values = profiles.map((profile) => profile.find((part) => part.label === label)?.value);
    return row(label, values, String).map((r) => ({ ...r, bars: values.map((v) => v ?? 0) }));
  });
}

export function combineRows(players: Prospect[]): Row[] {
  const seconds = (v: number) => `${formatForty(v)}s`;
  return [
    ...row("40-yard dash", players.map((p) => p.forty_time), seconds, "less"),
    ...row("Vertical", players.map((p) => p.vertical_in), (v) => `${v}"`),
    ...row("Broad jump", players.map((p) => p.broad_jump_in), formatBroadJump),
    ...row("Bench reps", players.map((p) => p.bench_press), whole),
    ...row("3-cone", players.map((p) => p.three_cone), seconds, "less"),
    ...row("Shuttle", players.map((p) => p.shuttle), seconds, "less"),
    ...row("Hand", players.map((p) => p.hand_size_raw), formatMeasurement),
    ...row("Arm", players.map((p) => p.arm_length_raw), formatMeasurement),
    ...row("Wingspan", players.map((p) => p.wingspan_raw), formatMeasurement),
    ...row("Athletic score out of 10", players.map((p) => p.ras_score), formatRAS),
  ];
}

export const compareUrl = (players: Prospect[]) => (players.length ? `/compare?ids=${players.map((p) => p.id).join(",")}` : "/compare");

const at = (position: Position) => SEED_PROSPECTS.filter((p) => p.position === position);

/** The top two at each position, and the next two quarterbacks. They follow the board. */
export const MATCHUPS: [Prospect, Prospect][] = [
  ...(["QB", "WR", "RB", "EDGE", "CB", "OT", "TE", "LB", "S", "DL", "IOL"] as Position[]).map((position) => at(position).slice(0, 2)),
  at("QB").slice(2, 4),
].filter((pair): pair is [Prospect, Prospect] => pair.length === 2);

/** The players ranked closest at the same position. */
export function rivalsOf(player: Prospect, count: number): Prospect[] {
  const gap = (p: Prospect) => Math.abs(p.overall_rank - player.overall_rank);
  return at(player.position).filter((p) => p.id !== player.id).sort((a, b) => gap(a) - gap(b)).slice(0, count)
    .sort((a, b) => a.overall_rank - b.overall_rank);
}
