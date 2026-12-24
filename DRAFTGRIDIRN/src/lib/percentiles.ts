import type { PlayerStats } from "@/app/players/[slug]/StatsTab";
import { DRAFT_YEAR } from "@/lib/site";
import type { Position, Prospect } from "@/types";

/**
 * Percentiles worked out from real college stats: the player's last season before the draft
 * against everyone else at the position in the same draft class. Nothing here is an opinion,
 * so traits no stat measures (arm talent, leadership, footwork) have no number.
 */
export interface StatPercentile {
  label: string;
  /** The stat itself, ready to show. */
  detail: string;
  /** Share of the other players at the position with a worse number, 0 to 100. */
  value: number;
}

export interface StatPercentiles {
  metrics: StatPercentile[];
  /** What the numbers mean, or why there are none. */
  note: string;
}

type Line = Record<string, number | string | null | undefined>;

interface Metric {
  label: string;
  /** The stat, or null when the player has too few tries for it to mean anything. */
  read: (line: Line) => number | null;
  show?: (value: number) => string;
  lowerIsBetter?: boolean;
}

const GROUP_NAMES: Partial<Record<Position, string>> = {
  QB: "quarterbacks", RB: "running backs", WR: "receivers", TE: "tight ends", EDGE: "edge rushers", DL: "defensive linemen",
  LB: "linebackers", CB: "cornerbacks", S: "safeties", K: "kickers", P: "punters",
};

/** Fewer players than this is not a comparison. */
const MIN_GROUP = 8;

const num = (line: Line, key: string) => (typeof line[key] === "number" ? line[key] : null);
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
  { label: "QB Hurries", read: (line: Line) => num(line, "qb_hurries") || null },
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

export function getStatPercentiles(
  prospect: Prospect,
  prospects: Prospect[],
  stats: Record<string, PlayerStats>,
): StatPercentiles {
  const { position } = prospect;
  const draftYear = prospect.draft_year ?? DRAFT_YEAR;
  const season = draftYear - 1;
  const none = (note: string): StatPercentiles => ({ metrics: [], note });

  const metrics = METRICS[position];
  if (!metrics) {
    return none(position === "LS"
      ? "Colleges don't publish individual stats for long snappers, so there is nothing to rank."
      : "Colleges don't publish individual stats for offensive linemen, so there is nothing to rank.");
  }
  const lineOf = (id: string): Line | undefined => stats[id]?.statsByYear[season];
  const line = lineOf(prospect.id);
  if (!line) return none(`No stats recorded for the ${season} season.`);

  const others = prospects
    .filter((p) => p.position === position && p.id !== prospect.id)
    .map((p) => lineOf(p.id))
    .filter((l) => l !== undefined);
  if (others.length < MIN_GROUP) {
    return none(`Too few ${GROUP_NAMES[position]} in the ${draftYear} class have stats to compare them.`);
  }

  const ranked = metrics.flatMap(({ label, read, show = count, lowerIsBetter }): StatPercentile[] => {
    const own = read(line);
    const rest = others.map(read).filter((v) => v !== null);
    if (own === null || rest.length < MIN_GROUP) return [];
    const beaten = rest.filter((v) => (lowerIsBetter ? v > own : v < own)).length;
    return [{ label, detail: show(own), value: Math.round((beaten / rest.length) * 100) }];
  });
  if (!ranked.length) return none(`Too few plays in ${season} to rank.`);
  return {
    metrics: ranked,
    note: `${season} stats against ${others.length} other ${GROUP_NAMES[position]} in this class. 80 means better than 80% of them.`,
  };
}
