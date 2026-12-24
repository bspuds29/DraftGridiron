/** Compares one combine result with every past player at the position. */
import { formatBroadJump } from "./utils";
import type { Position } from "@/types";

/** Name, year, overall pick (0 = not drafted), then a result per drill in the order of DRILLS (0 = none). */
export type PastRow = [string, number, number, ...number[]];
export type CheckPosition = Exclude<Position, "K" | "P" | "LS">;

export interface Drill {
  key: string;
  /** Such as "a good 40". */
  name: string;
  label: string;
  /** Lower is better. */
  timed: boolean;
  step: number;
  /** Width of a bar in the chart. */
  bin: number;
  /** What the players did, for "ran 4.42". */
  verb: string;
  best: string;
  worst: string;
  format: (value: number) => string;
}

const seconds = (value: number) => value.toFixed(2);
const inches = (value: number) => `${value}"`;

export const DRILLS: Drill[] = [
  { key: "forty", name: "40", label: "40-yard dash", timed: true, step: 0.01, bin: 0.04, verb: "ran", best: "Faster", worst: "Slower", format: seconds },
  { key: "vertical", name: "vertical", label: "Vertical jump", timed: false, step: 0.5, bin: 1, verb: "jumped", best: "Higher", worst: "Lower", format: inches },
  { key: "broad", name: "broad jump", label: "Broad jump", timed: false, step: 1, bin: 2, verb: "jumped", best: "Farther", worst: "Shorter", format: formatBroadJump },
  { key: "bench", name: "bench press", label: "Bench press", timed: false, step: 1, bin: 1, verb: "did", best: "More", worst: "Fewer", format: (value) => `${value} reps` },
  { key: "cone", name: "3-cone", label: "3-cone drill", timed: true, step: 0.01, bin: 0.06, verb: "ran", best: "Faster", worst: "Slower", format: seconds },
  { key: "shuttle", name: "shuttle", label: "Short shuttle", timed: true, step: 0.01, bin: 0.04, verb: "ran", best: "Faster", worst: "Slower", format: seconds },
];

/** Fewer past results than this is not a comparison. */
const MIN_RESULTS = 100;

export interface PastResult { name: string; year: number; pick: number; value: number }

export function resultsFor(rows: PastRow[], drill: Drill): PastResult[] {
  const at = 3 + DRILLS.indexOf(drill);
  return rows.filter((r) => r[at]).map((r) => ({ name: r[0], year: r[1], pick: r[2], value: r[at] as number }));
}

export const drillsFor = (rows: PastRow[]) => DRILLS.filter((drill) => resultsFor(rows, drill).length >= MIN_RESULTS);

export const middle = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(half)] : (sorted[half - 1] + sorted[half]) / 2;
};

/** From the share of players who did worse, counting ties as half. */
const VERDICTS: [number, string][] = [
  [95, "Yes, one of the best"],
  [80, "Yes, it's great"],
  [60, "Yes, it's good"],
  [40, "It's about average"],
  [20, "Not really, it's below average"],
  [0, "No, it's near the bottom"],
];

export function check(results: PastResult[], drill: Drill, value: number) {
  const beats = (a: number, b: number) => (drill.timed ? a < b : a > b);
  const better = results.filter((r) => beats(value, r.value)).length;
  const tied = results.filter((r) => r.value === value);
  const score = ((better + tied.length / 2) / results.length) * 100;
  return {
    /** Share of past players this result beats. */
    beaten: Math.floor((better / results.length) * 100),
    verdict: VERDICTS.find(([from]) => score >= from)![1],
    /** Earliest picks first: they are the names people know. */
    tied: [...tied].sort((a, b) => (a.pick || 999) - (b.pick || 999) || b.year - a.year),
    best: [...results].sort((a, b) => (drill.timed ? a.value - b.value : b.value - a.value) || b.year - a.year).slice(0, 3),
  };
}

/** Where drafted players were taken, to show what a usual result was. */
export const PICK_GROUPS: { label: string; from: number; to: number }[] = [
  { label: "Picks 1 to 32", from: 1, to: 32 },
  { label: "Picks 33 to 100", from: 33, to: 100 },
  { label: "Later picks", from: 101, to: 300 },
  { label: "Not drafted", from: 0, to: 0 },
];
