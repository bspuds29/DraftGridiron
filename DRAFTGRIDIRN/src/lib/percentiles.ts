import type { PlayerStats } from "@/app/players/[slug]/SeasonStats";
import { DRAFT_YEAR } from "@/lib/site";
import type { Position, Prospect } from "@/types";

/**
 * Percentiles worked out from real data, against everyone else at the position in the same
 * draft class. Nothing here is an opinion about film, so traits nobody measures (arm talent,
 * leadership, footwork) have no number, and a part with no data is left out, never guessed.
 */
export interface Percentile {
  label: string;
  /** What the number comes from, ready to show. */
  detail?: string;
  /** Share of the other players at the position with a worse number, 0 to 100. */
  value: number;
}

export interface PlayerPercentiles {
  /** The parts of the graph: production, efficiency, competition, recruiting, athleticism. */
  profile: Percentile[];
  profileNote: string;
  /** Every stat behind the production score. */
  stats: Percentile[];
  /** What the stat numbers mean, or why there are none. */
  statsNote: string;
}

/** Written by scripts/player-profile.mjs. */
export interface ProfileData {
  /** Average predicted points added per play. */
  efficiency?: number;
  /** Average SP+ rating of the teams on the schedule. */
  opponents?: number;
  recruit?: { rating: number; stars: number; year?: number };
}

type Line = Record<string, number | string | null | undefined>;

interface Metric {
  label: string;
  /** The stat, or null when the player has too few tries for it to mean anything. */
  read: (line: Line) => number | null;
  show?: (value: number) => string;
  lowerIsBetter?: boolean;
}

export const GROUP_NAMES: Record<Position, string> = {
  QB: "quarterbacks", RB: "running backs", WR: "receivers", TE: "tight ends",
  OT: "offensive tackles", IOL: "interior linemen", EDGE: "edge rushers", DL: "defensive linemen",
  LB: "linebackers", CB: "cornerbacks", S: "safeties", K: "kickers", P: "punters", LS: "long snappers",
};

/** Fewer players than this is not a comparison. */
const MIN_GROUP = 8;

const num = (line: Line, key: string) => (typeof line[key] === "number" ? line[key] : null);
/** Several stats added up, or null when none is recorded. */
const sum = (line: Line, keys: string[]) => {
  const values = keys.map((key) => num(line, key)).filter((v) => v !== null);
  const added = values.reduce((a, b) => a + b, 0);
  return !values.length || (added === 0 && keys[0] === "qb_hurries") ? null : added;
};
const total = (label: string, key: string): Metric => ({ label, read: (line) => num(line, key) });

/** made / tried, for players with at least `min` tries. */
function rate(label: string, made: string, tried: string, min: number, show: Metric["show"], lowerIsBetter = false): Metric {
  return {
    label, show, lowerIsBetter,
    read: (line) => {
      const [m, t] = [num(line, made), num(line, tried)];
      return m === null || t === null || t < min ? null : m / t;
    },
  };
}

const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
const decimal = (v: number) => v.toFixed(1);
const count = (v: number) => v.toLocaleString("en-US");

const RECEIVING = [
  total("Catches", "receptions"),
  total("Rec Yards", "rec_yds"),
  total("Rec TDs", "rec_tds"),
  rate("Yards / Catch", "rec_yds", "receptions", 15, decimal),
];
const FRONT = [
  total("Sacks", "sacks"),
  total("TFL", "tfl"),
  total("Tackles", "tackles"),
  // Some schools do not record hurries, and theirs come through as zero.
  { label: "QB Hurries", read: (line: Line) => sum(line, ["qb_hurries"]) },
  total("PBU", "pbu"),
];
const SECONDARY = [
  total("Interceptions", "ints"),
  total("PBU", "pbu"),
  total("Tackles", "tackles"),
  total("TFL", "tfl"),
];

const METRICS: Partial<Record<Position, Metric[]>> = {
  QB: [
    total("Pass Yards", "yards"),
    total("Pass TDs", "tds"),
    rate("Completion %", "completions", "attempts", 100, percent),
    rate("Yards / Attempt", "yards", "attempts", 100, decimal),
    rate("Avoiding INTs", "ints", "attempts", 100, (v) => `${percent(v)} picked off`, true),
    total("Rush Yards", "rush_yds"),
  ],
  RB: [
    total("Rush Yards", "rush_yds"),
    total("Rush TDs", "rush_tds"),
    rate("Yards / Carry", "rush_yds", "carries", 50, decimal),
    total("Catches", "receptions"),
    total("Rec Yards", "rec_yds"),
  ],
  WR: RECEIVING,
  TE: RECEIVING,
  EDGE: FRONT,
  DL: FRONT,
  LB: [
    total("Tackles", "tackles"),
    total("TFL", "tfl"),
    total("Sacks", "sacks"),
    total("PBU", "pbu"),
    total("Interceptions", "ints"),
  ],
  CB: SECONDARY,
  S: SECONDARY,
  K: [
    rate("Field Goal %", "fgm", "fga", 8, percent),
    total("Field Goals", "fgm"),
    { ...total("Longest", "long"), show: (v) => `${v} yards` },
    rate("Extra Point %", "xpm", "xpa", 8, percent),
  ],
  P: [
    rate("Yards / Punt", "yds", "punts", 20, decimal),
    rate("Inside the 20", "inside_20", "punts", 20, percent),
    { ...total("Longest", "long"), show: (v) => `${v} yards` },
  ],
};

/**
 * What counts as production: output only, because rates belong to efficiency.
 * Each entry is one measure, adding up the stats it names.
 */
const PRODUCTION: Partial<Record<Position, { measures: string[][]; words: string }>> = {
  QB: { measures: [["yards", "rush_yds"], ["tds", "rush_tds"]], words: "passing and rushing yards and touchdowns" },
  RB: { measures: [["rush_yds"], ["rush_tds"], ["rec_yds"]], words: "rushing yards, rushing touchdowns and receiving yards" },
  WR: { measures: [["receptions"], ["rec_yds"], ["rec_tds"]], words: "catches, yards and touchdowns" },
  TE: { measures: [["receptions"], ["rec_yds"], ["rec_tds"]], words: "catches, yards and touchdowns" },
  EDGE: { measures: [["sacks"], ["tfl"], ["qb_hurries"]], words: "sacks, tackles for loss and hurries" },
  DL: { measures: [["sacks"], ["tfl"], ["tackles"]], words: "sacks, tackles for loss and tackles" },
  LB: { measures: [["tackles"], ["tfl"], ["sacks"], ["pbu"]], words: "tackles, tackles for loss, sacks and passes broken up" },
  CB: { measures: [["ints"], ["pbu"], ["tackles"]], words: "interceptions, passes broken up and tackles" },
  S: { measures: [["ints"], ["pbu"], ["tackles"]], words: "interceptions, passes broken up and tackles" },
  K: { measures: [["fgm"], ["fg_pct"]], words: "field goals made and accuracy" },
};

/** Combine drills, and whether a lower number is better. */
const DRILLS: [keyof Prospect, boolean][] = [
  ["forty_time", true], ["vertical_in", false], ["broad_jump_in", false], ["three_cone", true], ["shuttle", true],
];
const MIN_DRILLS = 2;
const NO_DRILLS: Position[] = ["K", "P", "LS"];

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Share of the others with a worse number, or null without a number or enough others. */
function percentile(own: number | null, others: (number | null)[], lowerIsBetter = false): number | null {
  const rest = others.filter((v) => v !== null);
  if (own === null || rest.length < MIN_GROUP) return null;
  return (rest.filter((v) => (lowerIsBetter ? v > own : v < own)).length / rest.length) * 100;
}

/** One score per player: the average of their percentiles in several measures. */
function combined(group: Prospect[], measures: { read: (p: Prospect) => number | null; lowerIsBetter?: boolean }[], min: number) {
  const values = measures.map(({ read }) => group.map(read));
  return group.map((_, i) => {
    const scores = measures
      .map(({ lowerIsBetter }, m) => percentile(values[m][i], values[m].filter((_, other) => other !== i), lowerIsBetter))
      .filter((v) => v !== null);
    return scores.length >= min ? average(scores) : null;
  });
}

export function getPlayerPercentiles(
  prospect: Prospect,
  prospects: Prospect[],
  stats: Record<string, PlayerStats>,
  profiles: Record<string, ProfileData>,
): PlayerPercentiles {
  const { position } = prospect;
  const draftYear = prospect.draft_year ?? DRAFT_YEAR;
  const season = draftYear - 1;
  const groupName = GROUP_NAMES[position];
  const group = [prospect, ...prospects.filter((p) => p.position === position && p.id !== prospect.id)];
  const metrics = METRICS[position] ?? [];

  /** A percentile for the prospect, who is always first in the group. */
  const score = (label: string, values: (number | null)[], detail?: string): Percentile[] => {
    const value = percentile(values[0], values.slice(1));
    return value === null ? [] : [{ label, detail, value: Math.round(value) }];
  };

  const lineOf = (p: Prospect): Line | undefined => stats[p.id]?.statsByYear[season];
  const read = (metric: Metric) => (p: Prospect) => {
    const line = lineOf(p);
    return line ? metric.read(line) : null;
  };
  const ranked = metrics.flatMap((metric): Percentile[] => {
    const own = read(metric)(prospect);
    const value = percentile(own, group.slice(1).map(read(metric)), metric.lowerIsBetter);
    return own === null || value === null ? [] : [{ label: metric.label, detail: (metric.show ?? count)(own), value: Math.round(value) }];
  });

  const production = PRODUCTION[position];
  const output = (production?.measures ?? []).map((keys) => ({
    read: (p: Prospect) => { const line = lineOf(p); return line ? sum(line, keys) : null; },
  }));
  const data = profiles[prospect.id];
  const signed = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}`;
  const drills = DRILLS.map(([key, lowerIsBetter]) => ({ read: (p: Prospect) => (p[key] as number | undefined) ?? null, lowerIsBetter }));
  const drillsDone = drills.filter((d) => d.read(prospect) !== null).length;
  const profile = [
    ...score("Production", combined(group, output, 1)),
    ...score("Efficiency", group.map((p) => profiles[p.id]?.efficiency ?? null), data?.efficiency !== undefined ? `${data.efficiency.toFixed(2)} points added per play` : undefined),
    ...score("Competition", group.map((p) => profiles[p.id]?.opponents ?? null), data?.opponents !== undefined ? `opponents rated ${signed(data.opponents)}` : undefined),
    ...score("Recruiting", group.map((p) => profiles[p.id]?.recruit?.rating ?? null), data?.recruit && `${data.recruit.stars}-star, ${(data.recruit.rating * 100).toFixed(1)}`),
    ...score("Athleticism", combined(group, drills, MIN_DRILLS), `${drillsDone} combine drills`),
  ];

  const compared = `Compared with the other ${groupName} in the ${draftYear} class. 80 means better than 80% of them. Parts with no data are left off.`;
  const awaitingCombine = !NO_DRILLS.includes(position) && !prospects.some((p) => p.forty_time);
  return {
    profile,
    profileNote: !profile.length
      ? `There is not enough data on ${groupName} in the ${draftYear} class to compare them.`
      : awaitingCombine ? `${compared} Athleticism joins after the combine.` : compared,
    stats: ranked,
    statsNote: ranked.length
      ? `From the ${season} season.${production ? ` Production counts ${production.words}.` : ""}`
      : noStatsReason(),
  };

  function noStatsReason() {
    if (!metrics.length) return `Colleges don't publish individual stats for ${groupName}.`;
    if (!lineOf(prospect) && prospect.absence) return prospect.absence.text;
    if (!lineOf(prospect)) return `No stats recorded for the ${season} season.`;
    if (group.slice(1).filter(lineOf).length < MIN_GROUP) return `Too few ${groupName} in the ${draftYear} class have stats to compare them.`;
    return `Too few plays in ${season} to rank.`;
  }
}
