import type { PlayerStats } from "@/app/players/[slug]/StatsTab";
import type { Position, Prospect } from "@/types";
import { PROFILES, STATS } from "./college-stats";
import type { ProfileData } from "./percentiles";
import { SEED_PROSPECTS } from "./prospects-data";
import SCHOOL_COLORS from "./school-colors.json";
import { DRAFT_YEAR } from "./site";
import { formatHeight } from "./utils";

/** A number and what it counts, such as ["3,926", "pass yards"]. */
export type Figure = [value: string, label: string];

export interface CardInfo {
  /** Up to three, most important first: last season's stats, or size where there are none. */
  figures: Figure[];
  /** The figures are the player's size, not stats. */
  sizeOnly: boolean;
}

export interface SchoolColor {
  color: string;
  /** Too light for white text. */
  light: boolean;
}

type Line = Record<string, unknown>;
type Stat = [key: string, one: string, many: string, show?: (value: number) => string];

const decimal = (v: number) => v.toFixed(1);
const receiving: Stat[] = [["receptions", "catch", "catches"], ["rec_yds", "yard", "yards"], ["rec_tds", "TD", "TDs"]];
const sacks: Stat = ["sacks", "sack", "sacks"];
const losses: Stat = ["tfl", "tackle for loss", "tackles for loss"];
const tackles: Stat = ["tackles", "tackle", "tackles"];
const front = [sacks, losses, tackles];
const secondary: Stat[] = [["ints", "interception", "interceptions"], ["pbu", "pass broken up", "passes broken up"], tackles];

const CARD_STATS: Partial<Record<Position, Stat[]>> = {
  QB: [
    ["yards", "pass yard", "pass yards"],
    ["tds", "pass TD", "pass TDs"],
    ["pct", "completions", "completions", (v) => `${decimal(v * 100)}%`],
  ],
  RB: [["rush_yds", "rush yard", "rush yards"], ["rush_tds", "rush TD", "rush TDs"], ["rush_avg", "per carry", "per carry", decimal]],
  WR: receiving,
  TE: receiving,
  EDGE: front,
  DL: front,
  LB: [tackles, losses, sacks],
  CB: secondary,
  S: secondary,
  K: [["fgm", "field goal", "field goals"], ["long", "longest", "longest"]],
  P: [["avg", "per punt", "per punt", decimal], ["inside_20", "inside the 20", "inside the 20"]],
};

function statFigures(position: Position, line: Line): Figure[] {
  return (CARD_STATS[position] ?? []).flatMap(([key, one, many, show]): Figure[] => {
    const value = line[key];
    if (typeof value !== "number") return [];
    if (key === "fgm" && typeof line.fga === "number") return [[`${value}/${line.fga}`, many]];
    return [[show ? show(value) : value.toLocaleString("en-US"), value === 1 ? one : many]];
  });
}

function sizeFigures(p: Prospect, profile?: ProfileData): Figure[] {
  const figures: Figure[] = [];
  if (p.height_in) figures.push([formatHeight(p.height_in), "height"]);
  if (p.weight_lbs) figures.push([String(p.weight_lbs), "pounds"]);
  if (profile?.recruit) figures.push([`${profile.recruit.stars}-star`, "recruit"]);
  return figures;
}

/** What each player's card shows. Built on the server so the full stats file is never sent to the browser. */
export function getCardInfo(): Record<string, CardInfo> {
  const stats = STATS as unknown as Record<string, PlayerStats>;
  const profiles: Record<string, ProfileData> = PROFILES;
  return Object.fromEntries(SEED_PROSPECTS.map((p) => {
    const line = stats[p.id]?.statsByYear[DRAFT_YEAR - 1] as Line | undefined;
    const figures = line ? statFigures(p.position, line) : [];
    return [p.id, figures.length ? { figures, sizeOnly: false } : { figures: sizeFigures(p, profiles[p.id]), sizeOnly: true }];
  }));
}

/** WCAG contrast of white on a #rrggbb color. */
function whiteContrast(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** Colors for the schools in the class. A school without one keeps the card's neutral color. */
export function getSchoolColors(): Record<string, SchoolColor> {
  const colors: Record<string, string> = SCHOOL_COLORS;
  const schools = [...new Set(SEED_PROSPECTS.map((p) => p.school))].filter((school) => colors[school]);
  return Object.fromEntries(schools.map((school) => [school, { color: colors[school], light: whiteContrast(colors[school]) < 3 }]));
}
