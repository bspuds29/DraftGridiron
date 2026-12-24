"use client";

import { useState, useEffect, useRef } from "react";
import { Prospect } from "@/types";
import headshotMapRaw from "@/lib/cfbd-headshots.json";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { getPercentilesByProspect } from "@/lib/percentiles";
import { AFC_DIVS, NFC_DIVS, TEAMS, TEAM_ABBRS as ALL_ABBRS, TEAM_NAMES } from "@/lib/teams";
import { DRAFT_YEAR } from "@/lib/site";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useScoutingReport } from "@/hooks/useScoutingReport";
import { CollegeLogo, TeamLogo } from "@/components/ui/Logos";
import { BoltIcon, CloseIcon, PauseIcon, PlayIcon, RestartIcon, SkipIcon, SwapIcon } from "@/components/ui/icons";
import PositionBadge from "@/components/ui/PositionBadge";
import GradeBar from "@/components/ui/GradeBar";
import PercentileBar from "@/components/ui/PercentileBar";
import RadarChart from "@/components/charts/RadarChart";
import {
  formatBroadJump, alpha, formatHeight,
  formatForty,
  formatRAS,
  formatMeasurement,
  getPositionColor,
  getGradeColor,
  pressable,
} from "@/lib/utils";

const headshotMap = headshotMapRaw as Record<string, string>;

// Full draft order — all 7 rounds, 257 picks
// via = original team the pick was traded from; "COMP" = compensatory selection
type RawPick = { abbr: string; via?: string };
const DRAFT_ORDER_BY_ROUND: RawPick[][] = [
  // ── Round 1 ──────────────────────────────────────────────────────────────
  [
    { abbr: "LV" }, { abbr: "NYJ" }, { abbr: "ARI" }, { abbr: "TEN" },
    { abbr: "NYG" }, { abbr: "CLE" }, { abbr: "WAS" }, { abbr: "NO" },
    { abbr: "KC" }, { abbr: "NYG", via: "CIN" }, { abbr: "MIA" }, { abbr: "DAL" },
    { abbr: "LAR", via: "ATL" }, { abbr: "BAL" }, { abbr: "TB" },
    { abbr: "NYJ", via: "IND" }, { abbr: "DET" }, { abbr: "MIN" },
    { abbr: "CAR" }, { abbr: "DAL", via: "GB" }, { abbr: "PIT" },
    { abbr: "LAC" }, { abbr: "PHI" }, { abbr: "CLE", via: "JAX" },
    { abbr: "CHI" }, { abbr: "BUF" }, { abbr: "SF" }, { abbr: "HOU" },
    { abbr: "KC", via: "LAR" }, { abbr: "MIA", via: "DEN" },
    { abbr: "NE" }, { abbr: "SEA" },
  ],
  // ── Round 2 ──────────────────────────────────────────────────────────────
  [
    { abbr: "NYJ" }, { abbr: "ARI" }, { abbr: "TEN" }, { abbr: "LV" },
    { abbr: "NYG" }, { abbr: "HOU", via: "WAS" }, { abbr: "CLE" },
    { abbr: "KC" }, { abbr: "CIN" }, { abbr: "NO" }, { abbr: "MIA" },
    { abbr: "NYJ", via: "DAL" }, { abbr: "BAL" }, { abbr: "TB" },
    { abbr: "IND" }, { abbr: "ATL" }, { abbr: "MIN" }, { abbr: "DET" },
    { abbr: "CAR" }, { abbr: "GB" }, { abbr: "PIT" }, { abbr: "PHI" },
    { abbr: "LAC" }, { abbr: "JAX" }, { abbr: "CHI" }, { abbr: "SF" },
    { abbr: "HOU" }, { abbr: "CHI", via: "BUF" }, { abbr: "LAR" },
    { abbr: "DEN" }, { abbr: "NE" }, { abbr: "SEA" },
  ],
  // ── Round 3 ──────────────────────────────────────────────────────────────
  [
    { abbr: "ARI" }, { abbr: "TEN" }, { abbr: "LV" },
    { abbr: "PHI", via: "NYJ" }, { abbr: "HOU", via: "NYG" },
    { abbr: "CLE" }, { abbr: "WAS" }, { abbr: "CIN" }, { abbr: "NO" },
    { abbr: "KC" }, { abbr: "MIA" }, { abbr: "PIT", via: "DAL" },
    { abbr: "TB" }, { abbr: "IND" }, { abbr: "ATL" }, { abbr: "BAL" },
    { abbr: "JAX", via: "DET" }, { abbr: "MIN" }, { abbr: "CAR" },
    { abbr: "GB" }, { abbr: "PIT" }, { abbr: "LAC" },
    { abbr: "MIA", via: "PHI" }, { abbr: "JAX" }, { abbr: "CHI" },
    { abbr: "MIA", via: "HOU" }, { abbr: "BUF" }, { abbr: "DAL", via: "SF" },
    { abbr: "LAR" }, { abbr: "MIA", via: "DEN" }, { abbr: "NE" },
    { abbr: "SEA" },
    { abbr: "MIN", via: "COMP" }, { abbr: "PHI", via: "COMP" },
    { abbr: "PIT", via: "COMP" }, { abbr: "JAX", via: "DET" }, // Special Comp from Lions
  ],
  // ── Round 4 ──────────────────────────────────────────────────────────────
  [
    { abbr: "TEN" }, { abbr: "LV" }, { abbr: "NYJ" }, { abbr: "ARI" },
    { abbr: "NYG" }, { abbr: "HOU", via: "WAS" }, { abbr: "CLE" },
    { abbr: "DEN", via: "NO" }, { abbr: "KC" }, { abbr: "CIN" },
    { abbr: "DEN", via: "MIA" }, { abbr: "DAL" }, { abbr: "IND" },
    { abbr: "PHI", via: "ATL" }, { abbr: "BAL" }, { abbr: "TB" },
    { abbr: "LV", via: "MIN" }, { abbr: "DET" }, { abbr: "CAR" },
    { abbr: "GB" }, { abbr: "PIT" }, { abbr: "ATL", via: "PHI" },
    { abbr: "LAC" }, { abbr: "JAX" }, { abbr: "NE", via: "CHI" },
    { abbr: "BUF" }, { abbr: "SF" }, { abbr: "DET", via: "HOU" },
    { abbr: "CHI", via: "LAR" }, { abbr: "MIA", via: "DEN" },
    { abbr: "NE" }, { abbr: "NO", via: "SEA" },
    { abbr: "SF", via: "COMP" }, { abbr: "LV", via: "COMP" },
    { abbr: "PIT", via: "COMP" }, { abbr: "NO", via: "COMP" },
    { abbr: "PHI", via: "COMP" }, { abbr: "SF", via: "COMP" },
    { abbr: "SF", via: "COMP" }, { abbr: "NYJ", via: "COMP" },
  ],
  // ── Round 5 ──────────────────────────────────────────────────────────────
  [
    { abbr: "HOU", via: "LV" }, { abbr: "TEN", via: "NYJ" },
    { abbr: "ARI" }, { abbr: "TEN", via: "LAR" }, { abbr: "NYG" },
    { abbr: "CLE" }, { abbr: "WAS" }, { abbr: "KC" },
    { abbr: "CLE", via: "CIN" }, { abbr: "NO" }, { abbr: "MIA" },
    { abbr: "DAL" }, { abbr: "PHI", via: "ATL" }, { abbr: "BAL" },
    { abbr: "TB" }, { abbr: "IND" }, { abbr: "DET" },
    { abbr: "CAR", via: "MIN" }, { abbr: "CAR" }, { abbr: "GB" },
    { abbr: "PIT" }, { abbr: "BAL", via: "LAC" },
    { abbr: "MIN", via: "PHI" }, { abbr: "JAX" },
    { abbr: "BUF", via: "CHI" }, { abbr: "JAX", via: "SF" },
    { abbr: "HOU", via: "PHI" }, { abbr: "BUF" },
    { abbr: "KC", via: "LAR" }, { abbr: "DEN" }, { abbr: "NE" },
    { abbr: "NO", via: "SEA" },
    { abbr: "BAL", via: "COMP" }, { abbr: "BAL", via: "COMP" },
    { abbr: "LV", via: "COMP" }, { abbr: "KC", via: "COMP" },
    { abbr: "DAL", via: "COMP" }, { abbr: "PHI", via: "COMP" },
    { abbr: "NYJ", via: "COMP" }, { abbr: "DAL", via: "COMP" },
    { abbr: "DET", via: "COMP" },
  ],
  // ── Round 6 ──────────────────────────────────────────────────────────────
  [
    { abbr: "BUF", via: "NYJ" }, { abbr: "ARI" }, { abbr: "TEN" },
    { abbr: "LV" }, { abbr: "NYG" }, { abbr: "WAS" },
    { abbr: "SEA", via: "CLE" }, { abbr: "CIN" }, { abbr: "NO" },
    { abbr: "NE", via: "KC" }, { abbr: "NYG", via: "MIA" },
    { abbr: "NYG", via: "DAL" }, { abbr: "TEN", via: "BAL" },
    { abbr: "TB" }, { abbr: "MIN", via: "IND" },
    { abbr: "PHI", via: "ATL" }, { abbr: "NE", via: "MIN" },
    { abbr: "CIN", via: "DET" }, { abbr: "CAR" }, { abbr: "GB" },
    { abbr: "NE", via: "PIT" }, { abbr: "JAX", via: "PHI" },
    { abbr: "LAC" }, { abbr: "DET", via: "JAX" },
    { abbr: "CLE", via: "CHI" }, { abbr: "LAR", via: "HOU" },
    { abbr: "LV", via: "BUF" }, { abbr: "WAS", via: "SF" },
    { abbr: "KC", via: "LAR" }, { abbr: "BAL", via: "DEN" },
    { abbr: "NE" }, { abbr: "DET", via: "SEA" },
    { abbr: "IND", via: "PIT" }, // Comp
    { abbr: "ATL", via: "PHI" }, // Comp
    { abbr: "PIT", via: "COMP" },
  ],
  // ── Round 7 ──────────────────────────────────────────────────────────────
  [
    { abbr: "ARI" }, { abbr: "DAL", via: "TEN" }, { abbr: "LV" },
    { abbr: "BUF", via: "NYJ" }, { abbr: "CIN", via: "NYG" },
    { abbr: "DET", via: "CLE" }, { abbr: "WAS" },
    { abbr: "PIT", via: "NO" }, { abbr: "TEN", via: "KC" },
    { abbr: "CIN" }, { abbr: "MIA" }, { abbr: "NYJ", via: "DAL" },
    { abbr: "TB" }, { abbr: "PIT", via: "IND" }, { abbr: "ATL" },
    { abbr: "LAR", via: "BAL" }, { abbr: "JAX", via: "DET" },
    { abbr: "MIN" }, { abbr: "MIN", via: "CAR" }, { abbr: "GB" },
    { abbr: "PIT" }, { abbr: "MIA", via: "LAC" },
    { abbr: "CHI", via: "PHI" }, { abbr: "JAX" }, { abbr: "CHI" },
    { abbr: "NYJ", via: "BUF" }, { abbr: "HOU", via: "SF" },
    { abbr: "MIN", via: "HOU" }, { abbr: "JAX", via: "LAR" },
    { abbr: "DEN" }, { abbr: "NE" }, { abbr: "CLE", via: "SEA" },
    { abbr: "IND", via: "COMP" }, { abbr: "BAL", via: "COMP" },
    { abbr: "LAR", via: "COMP" }, { abbr: "LAR", via: "COMP" },
    { abbr: "BAL", via: "COMP" }, { abbr: "IND", via: "COMP" },
    { abbr: "GB", via: "COMP" }, { abbr: "DEN", via: "COMP" },
    { abbr: "DEN", via: "COMP" },
  ],
];

const TEAM_NEEDS: Record<string, { t1: string[]; t2: string[] }> = Object.fromEntries(
  TEAMS.map((t) => [t.abbr, { t1: t.critical, t2: t.high }]),
);

// Pick #1 always goes to the #1 overall prospect (unless the user holds that pick)
function pickFirstOverall(available: Prospect[]): Prospect | null {
  return available.find((p) => p.overall_rank === 1) ?? available[0] ?? null;
}

// CPU pick logic: blend team needs weighting + randomness
function simulateCpuPick(
  teamAbbr: string,
  available: Prospect[],
  teamNeedsSlider: number, // 0–100
  randomnessSlider: number // 0–100
): Prospect | null {
  if (available.length === 0) return null;

  const needs = TEAM_NEEDS[teamAbbr] || { t1: [], t2: [] };
  const needsWeight = teamNeedsSlider / 100;   // 0 = ignore needs, 1 = heavy needs
  const randWeight  = randomnessSlider / 100;  // 0 = pure BPA, 1 = very random

  // Pool size: at rand=0 consider top 3, at rand=100 consider top 30
  const poolSize = Math.max(1, Math.round(3 + randWeight * 27));
  const pool = available.slice(0, Math.min(poolSize, available.length));

  const scored = pool.map((p) => {
    // Base: normalized composite grade (higher = better)
    let score = p.composite_grade / 100;

    // Team needs bonus
    if (needs.t1.includes(p.position)) score += needsWeight * 0.45;
    else if (needs.t2.includes(p.position)) score += needsWeight * 0.20;

    // Random noise (increases with randomness slider)
    score += (Math.random() - 0.3) * randWeight * 0.5;

    return { p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].p;
}

interface DraftPick {
  round: number;
  pick: number;
  teamAbbr: string;
  via?: string;
  prospect: Prospect | null;
}

type Phase = "setup" | "draft";

function buildPicks(rounds: number): DraftPick[] {
  const picks: DraftPick[] = [];
  let overall = 1;
  for (let r = 1; r <= rounds && r <= DRAFT_ORDER_BY_ROUND.length; r++) {
    for (const team of DRAFT_ORDER_BY_ROUND[r - 1]) {
      picks.push({ round: r, pick: overall++, teamAbbr: team.abbr, via: team.via, prospect: null });
    }
  }
  return picks;
}

// ── GRADING ──────────────────────────────────────────────────────────────────

function scoreToGrade(score: number): string {
  if (score >= 95) return "A+";
  if (score >= 88) return "A";
  if (score >= 82) return "A-";
  if (score >= 77) return "B+";
  if (score >= 72) return "B";
  if (score >= 67) return "B-";
  if (score >= 62) return "C+";
  if (score >= 57) return "C";
  if (score >= 50) return "C-";
  if (score >= 44) return "D+";
  if (score >= 38) return "D";
  return "F";
}

function gradeColor(grade: string): string {
  if (grade.startsWith("A")) return "#7fff00";
  if (grade.startsWith("B")) return "#00e5ff";
  if (grade.startsWith("C")) return "#ffd700";
  if (grade.startsWith("D")) return "#ff8c00";
  return "#ff3d57";
}

function valueLabel(diff: number): string {
  if (diff > 20) return "Steal";
  if (diff > 8)  return "Great Value";
  if (diff > 2)  return "Good Value";
  if (diff > -3) return "Fair Pick";
  if (diff > -10) return "Slight Reach";
  if (diff > -20) return "Reach";
  return "Major Reach";
}

interface ScoredPick {
  pick: DraftPick;
  score: number;
  grade: string;
  label: string;
  gradeColor: string;
}

function gradePick(
  pick: DraftPick,
  allPicks: DraftPick[],
  allProspects: Prospect[]
): ScoredPick {
  const p = pick.prospect!;
  const pickNum = pick.pick;
  const needs = TEAM_NEEDS[pick.teamAbbr] || { t1: [], t2: [] };

  // Value: how far did the player fall (or get reached)?
  const diff = pickNum - p.overall_rank;
  const valueScore = Math.min(28, Math.max(-28, (diff / Math.max(allPicks.length, 1)) * 60));

  // Needs fit — reward needs, no penalty for non-needs
  const needsScore = needs.t1.includes(p.position) ? 10
    : needs.t2.includes(p.position) ? 4 : 0;

  // Composite grade quality (centered around 80)
  const qualityScore = Math.min(7, Math.max(-7, (p.composite_grade - 80) / 3));

  // BPA penalty: lighter — -1 per position back in available pool, cap -10
  const takenIds = new Set(
    allPicks.filter((ap) => ap.pick < pickNum && ap.prospect).map((ap) => ap.prospect!.id)
  );
  const availAtPick = allProspects
    .filter((pr) => !takenIds.has(pr.id))
    .sort((a, b) => a.overall_rank - b.overall_rank);
  const bpaIdx = availAtPick.findIndex((pr) => pr.id === p.id);
  const bpaScore = Math.max(-7, -(bpaIdx < 0 ? 6 : bpaIdx) * 1);

  // Base of 73: pick at exact value with T1 need → A-; no need → B
  const raw = 73 + valueScore + needsScore + qualityScore + bpaScore;
  const score = Math.min(100, Math.max(0, raw));
  const grade = scoreToGrade(score);

  return { pick, score, grade, label: valueLabel(diff), gradeColor: gradeColor(grade) };
}

function SliderInput({
  label,
  leftLabel,
  rightLabel,
  value,
  onChange,
  color = "var(--accent)",
}: {
  label: string;
  leftLabel: string;
  rightLabel: string;
  value: number;
  onChange: (v: number) => void;
  color?: string;
}) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text2)", letterSpacing: "0.1em" }}>{label}</span>
        <span className="text-[11px] font-bold" style={{ color, fontFamily: "var(--font-space-mono, monospace)" }}>{value}</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
        style={{
          background: `linear-gradient(to right, ${color} 0%, ${color} ${value}%, var(--border2) ${value}%, var(--border2) 100%)`,
          outline: "none",
        }}
      />
      <div className="flex justify-between mt-1">
        <span className="text-[11px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>{leftLabel}</span>
        <span className="text-[11px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>{rightLabel}</span>
      </div>
    </div>
  );
}

// ─── TRADE SYSTEM ─────────────────────────────────────────────────────────────

/** All tunable constants in one place */
const TRADE_CFG = {
  curve:         { base: 3000, exp: 0.55 },
  // Projected pick positions per tier/round (used for future picks)
  tierPositions: {
    bad:     [8,  40, 72,  104, 136, 168, 200],
    average: [16, 48, 80,  112, 144, 176, 208],
    good:    [26, 58, 90,  122, 154, 186, 218],
  },
  // CPU acceptance thresholds (fairness% needed for CPU to accept)
  thresholds: {
    neutral:    103,
    rebuilding: 98,   // lowers when gaining picks
    rebuildingDefend: 105, // rises when giving top pick
    contender:  101,
    contenderDefend: 108,  // rises when giving top-50
  },
  // Extra required % for QB trades
  qbBonus: { top10: 10, top5: 15 },
  // Extra required % when CPU gets only futures
  futureRisk: { allFuture: 5, mixed: 2 },
  // Top pick value premiums (added to required threshold)
  topPickPremium: { top5: 8, top10: 5 },
};

/** Value of any pick number using the smooth declining curve */
function pickValue(pickNum: number): number {
  return Math.round(TRADE_CFG.curve.base / Math.pow(pickNum, TRADE_CFG.curve.exp));
}

/** Tier of a team — drives CPU acceptance behavior */
const TEAM_TIERS: Record<string, "bad" | "average" | "good"> = {
  // Rebuilding / high picks
  LV: "bad", NYJ: "bad", ARI: "bad", TEN: "bad", NYG: "bad",
  CLE: "bad", WAS: "bad", NO: "bad", CAR: "bad",
  // Average / mid-round picks
  KC: "average", CIN: "average", MIA: "average", DAL: "average",
  BAL: "average", TB: "average", IND: "average", DET: "average",
  MIN: "average", GB: "average", PIT: "average", LAC: "average",
  JAX: "average", CHI: "average",
  // Contenders / late picks
  SF: "good", HOU: "good", LAR: "good", BUF: "good",
  PHI: "good", NE: "good", SEA: "good", DEN: "good", ATL: "good",
};
function getTeamTier(abbr: string): "bad" | "average" | "good" {
  return TEAM_TIERS[abbr] ?? "average";
}

// ─── FUTURE PICKS ─────────────────────────────────────────────────────────────

interface FuturePick {
  id: string;
  teamAbbr: string;        // who currently holds this pick
  originalTeam?: string;   // source team if acquired via trade
  year: number;
  round: number;
  note?: string;
}

/** Projected value of a future pick: estimate position by team tier, then apply time discount */
function futurePickValue(pick: FuturePick): number {
  const tier = getTeamTier(pick.originalTeam ?? pick.teamAbbr);
  const projectedPos = TRADE_CFG.tierPositions[tier][pick.round - 1]; // round 1→idx 0
  const base = pickValue(projectedPos);
  const yearsOut = pick.year - DRAFT_YEAR;
  const discount = yearsOut === 1 ? 0.85 : yearsOut === 2 ? 0.70 : 0.55; // 3yr extrapolated
  return Math.round(base * discount);
}

/** Every team's picks in rounds 1–3 of the next three drafts, with known trades applied. */
const FUTURE_PICKS: FuturePick[] = (() => {
  const ALL = ["ARI","ATL","BAL","BUF","CAR","CHI","CIN","CLE","DAL","DEN","DET","GB",
               "HOU","IND","JAX","KC","LV","LAC","LAR","MIA","MIN","NE","NO","NYG",
               "NYJ","PHI","PIT","SF","SEA","TB","TEN","WAS"];
  const picks: FuturePick[] = [];

  // 2027 traded-out picks (team-round combos that no longer belong to that team)
  const tradedOut2027 = new Set(["DAL-1", "GB-1", "IND-1", "LAR-3"]);

  for (const team of ALL) {
    for (const year of [DRAFT_YEAR + 1, DRAFT_YEAR + 2, DRAFT_YEAR + 3]) {
      for (const round of [1, 2, 3]) {
        if (year === 2027 && tradedOut2027.has(`${team}-${round}`)) continue;
        picks.push({ id: `${team}-${year}-${round}`, teamAbbr: team, year, round });
      }
    }
  }

  // 2027 acquired / extra picks (from CSV)
  picks.push({ id: "KC-2027-3-LAR",  teamAbbr: "KC",  year: 2027, round: 3, originalTeam: "LAR", note: "via LAR (McDuffie trade)" });
  picks.push({ id: "NYJ-2027-1-IND", teamAbbr: "NYJ", year: 2027, round: 1, originalTeam: "IND", note: "via IND (Gardner trade)" });
  picks.push({ id: "NYJ-2027-1-DAL", teamAbbr: "NYJ", year: 2027, round: 1, originalTeam: "DAL", note: "via DAL (Williams trade, conditional)" });
  // DAL holds GB's 2027 R1 (acquired in Parsons trade); their own goes to NYJ
  picks.push({ id: "DAL-2027-1-GB",  teamAbbr: "DAL", year: 2027, round: 1, originalTeam: "GB",  note: "via GB (Parsons trade)" });

  return picks.sort((a, b) => a.year - b.year || a.round - b.round);
})();

/** Minimum fairness% the CPU will accept */
function cpuMinAccept(
  cpuTeam: string,
  cpuGainingPicks: boolean,
  cpuGivingTop50: boolean,
  userInTop10: boolean,
  userInTop5: boolean,
  cpuOnlyGettingFutures: boolean,
  cpuGettingMixedFutures: boolean,
): number {
  const tier = getTeamTier(cpuTeam);
  let min = TRADE_CFG.thresholds.neutral;

  if (tier === "bad") {
    min = cpuGainingPicks ? TRADE_CFG.thresholds.rebuilding : TRADE_CFG.thresholds.rebuildingDefend;
  } else if (tier === "good") {
    min = cpuGivingTop50 ? TRADE_CFG.thresholds.contenderDefend : TRADE_CFG.thresholds.contender;
  }

  // QB trade-up premium raises required threshold
  if (userInTop5)       min += TRADE_CFG.topPickPremium.top5 + TRADE_CFG.qbBonus.top5;
  else if (userInTop10) min += TRADE_CFG.topPickPremium.top10 + TRADE_CFG.qbBonus.top10;

  // Future pick risk
  if (cpuOnlyGettingFutures)   min += TRADE_CFG.futureRisk.allFuture;
  else if (cpuGettingMixedFutures) min += TRADE_CFG.futureRisk.mixed;

  return min;
}

// ─── TradeModal ───────────────────────────────────────────────────────────────
interface TradeModalProps {
  picks: DraftPick[];        // current simulation picks (may be 1-7 rounds)
  allPicks: DraftPick[];     // full 7-round inventory for trading
  futures: FuturePick[];     // future picks with their current holders
  userTeams: string[];
  defaultCpuTeam: string | null;
  onClose: () => void;
  onAccept: (userGiving: number[], cpuGiving: number[], cpuTeam: string, userFutures: string[], cpuFutures: string[]) => void;
}

function TradeModal({ picks, allPicks, futures, userTeams, defaultCpuTeam, onClose, onAccept }: TradeModalProps) {
  // Sort CPU teams by their next upcoming pick — first check current sim, then fall back to full 7-round inventory
  const cpuNextPickInfo = (abbr: string): { pick: number; round: number; simOnly: boolean } => {
    const inSim = picks.find(p => p.teamAbbr === abbr && p.prospect === null);
    if (inSim) return { pick: inSim.pick, round: inSim.round, simOnly: true };
    const inFull = allPicks.find(p => p.teamAbbr === abbr && p.prospect === null);
    if (inFull) return { pick: inFull.pick, round: inFull.round, simOnly: false };
    return { pick: 9999, round: 0, simOnly: false };
  };
  const allCpuTeams = Object.keys(TEAM_NAMES)
    .filter(t => !userTeams.includes(t))
    .sort((a, b) => cpuNextPickInfo(a).pick - cpuNextPickInfo(b).pick);
  const [tradeTeam, setTradeTeam] = useState<string>(defaultCpuTeam ?? allCpuTeams[0] ?? ""); // allCpuTeams already sorted by next pick
  const [userGiving, setUserGiving] = useState<number[]>([]);       // current pick nums
  const [cpuGiving, setCpuGiving] = useState<number[]>([]);
  const [userFutures, setUserFutures] = useState<string[]>([]);     // future pick ids
  const [cpuFutures, setCpuFutures] = useState<string[]>([]);
  const [offered, setOffered] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [showFutures, setShowFutures] = useState(false);

  useEscapeKey(true, onClose);

  const reset = () => { setOffered(false); setSuggestion(null); };
  const handleTeamChange = (t: string) => { setTradeTeam(t); setCpuGiving([]); setCpuFutures([]); reset(); };
  const toggleCurrent = (arr: number[], set: (v: number[]) => void, n: number) => { set(arr.includes(n) ? arr.filter(x => x !== n) : [...arr, n]); reset(); };
  const toggleFuture  = (arr: string[], set: (v: string[]) => void, id: string) => { set(arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id]); reset(); };

  const takenPickNums = new Set(picks.filter(p => p.prospect !== null).map(p => p.pick));
  const userAvail   = allPicks.filter(p => userTeams.includes(p.teamAbbr) && !takenPickNums.has(p.pick)).sort((a, b) => a.pick - b.pick);
  const cpuAvail    = allPicks.filter(p => p.teamAbbr === tradeTeam && !takenPickNums.has(p.pick)).sort((a, b) => a.pick - b.pick);
  const userFutAvail = futures.filter(p => userTeams.includes(p.teamAbbr));
  const cpuFutAvail  = futures.filter(p => p.teamAbbr === tradeTeam);

  // Values
  const userCurVal = userGiving.reduce((s, n) => s + pickValue(n), 0);
  const cpuCurVal  = cpuGiving.reduce((s, n) => s + pickValue(n), 0);
  const userFutVal = userFutures.reduce((s, id) => { const p = futures.find(fp => fp.id === id); return s + (p ? futurePickValue(p) : 0); }, 0);
  const cpuFutVal  = cpuFutures.reduce((s, id) => { const p = futures.find(fp => fp.id === id); return s + (p ? futurePickValue(p) : 0); }, 0);
  const userVal = userCurVal + userFutVal;
  const cpuVal  = cpuCurVal  + cpuFutVal;
  // What the CPU gets as a share of what it gives up.
  const fairness = cpuVal > 0 ? (userVal / cpuVal) * 100 : 0;

  // Future pick risk flags
  const cpuGettingOnlyFutures = userFutures.length > 0 && userGiving.length === 0;
  const cpuGettingMixed       = userFutures.length > 0 && userGiving.length > 0;

  const cpuGivingTop50 = cpuGiving.some(n => n <= 50);
  const userInTop10    = cpuGiving.some(n => n <= 10);
  const userInTop5     = cpuGiving.some(n => n <= 5);
  const cpuGainsPicks  = (userGiving.length + userFutures.length) > (cpuGiving.length + cpuFutures.length);

  const minAccept = cpuMinAccept(tradeTeam, cpuGainsPicks, cpuGivingTop50, userInTop10, userInTop5, cpuGettingOnlyFutures, cpuGettingMixed);
  const totalUserSide = userGiving.length + userFutures.length;
  const totalCpuSide  = cpuGiving.length + cpuFutures.length;
  const barPct    = Math.min(100, userVal > 0 && cpuVal > 0 ? (fairness / minAccept) * 100 : 0);
  const accepted  = barPct >= 100;
  const canOffer  = totalUserSide > 0 && totalCpuSide > 0;

  const barLabel =
    barPct < 50  ? "Far Off" :
    barPct < 75  ? "Close" :
    barPct < 90  ? "Very Close" :
    barPct < 100 ? "Almost There" : "Accepted";

  const barColor =
    barPct < 50  ? "#ff3d57" :
    barPct < 75  ? "#ff8c00" :
    barPct < 90  ? "#ffd700" :
    barPct < 100 ? "#7fff00" : "#00e5ff";

  // Add the cheapest of the user's remaining picks that closes the gap, or the
  // most valuable one if no single pick is enough.
  const handleMakeItWork = () => {
    const gap = (minAccept / 100) * cpuVal - userVal;
    const options = [
      ...userFutAvail.filter((p) => !userFutures.includes(p.id)).map((p) => ({
        value: futurePickValue(p),
        label: `${p.year} R${p.round}`,
        add: () => { setUserFutures((prev) => [...prev, p.id]); setShowFutures(true); },
      })),
      ...userAvail.filter((p) => !userGiving.includes(p.pick)).map((p) => ({
        value: pickValue(p.pick),
        label: `Pick ${p.pick}`,
        add: () => setUserGiving((prev) => [...prev, p.pick]),
      })),
    ].sort((a, b) => a.value - b.value);
    const best = options.find((o) => o.value >= gap) ?? options[options.length - 1];
    setOffered(false);
    if (!best) { setSuggestion("You have no picks left to add."); return; }
    best.add();
    setSuggestion(`Added your ${best.label} to close the gap.`);
  };

  const tierLabel = getTeamTier(tradeTeam) === "bad" ? "Rebuilding" : getTeamTier(tradeTeam) === "good" ? "Contender" : "Neutral";
  const tierColor = getTeamTier(tradeTeam) === "bad" ? "#ff6b35" : getTeamTier(tradeTeam) === "good" ? "#7fff00" : "var(--accent)";

  // Pick row renderer — no point values shown
  const renderPick = (p: DraftPick, on: boolean, onClick: () => void, onColor: string) => (
    <div key={p.pick} {...pressable(onClick)} aria-pressed={on} style={{
      padding: "10px 16px", cursor: "pointer",
      display: "flex", alignItems: "center", gap: 10,
      background: on ? alpha(onColor, 7) : "transparent",
      borderLeft: `2px solid ${on ? onColor : "transparent"}`,
      transition: "all 0.13s",
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: on ? onColor : "var(--text)", display: "flex", alignItems: "center", gap: 5 }}>
          {p.pick <= 10 && <span style={{ fontSize: 11, color: "var(--gold)" }}>★</span>}
          Pick {p.pick}
          <span style={{ fontSize: 11, color: "var(--text3)", fontWeight: 400 }}>· R{p.round}</span>
        </div>
        <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{TEAM_NAMES[p.teamAbbr]}</div>
      </div>
      <div style={{
        width: 16, height: 16, borderRadius: 4, flexShrink: 0,
        border: `1.5px solid ${on ? onColor : "var(--border2)"}`,
        background: on ? onColor : "transparent",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {on && <span style={{ color: onColor === "var(--accent3)" ? "#050810" : "#fff", fontSize: 11 }}>✓</span>}
      </div>
    </div>
  );

  return (
    <div onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(0,0,0,0.82)",
      display: "flex", alignItems: "center", justifyContent: "center",
      backdropFilter: "blur(6px)",
    }}>
      <div role="dialog" aria-modal="true" aria-label="Propose a trade" style={{
        width: 860, maxWidth: "96vw",
        background: "var(--bg)", border: "1px solid var(--border2)",
        borderRadius: 18, overflow: "hidden",
        display: "flex", flexDirection: "column", maxHeight: "88vh",
        boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
      }}>

        {/* ── Header ── */}
        <div style={{
          padding: "13px 20px",
          background: "linear-gradient(135deg, rgba(255,215,0,0.07), transparent 70%)",
          borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "center", gap: 14, flexShrink: 0,
        }}>
          <SwapIcon size={14} />
          <div>
            <div style={{ fontSize: 11, letterSpacing: "0.18em", color: "var(--gold)", textTransform: "uppercase", fontFamily: "var(--font-orbitron, monospace)" }}>Trade Machine</div>
            <div style={{ fontSize: 14, fontWeight: 900, color: "var(--text)", fontFamily: "var(--font-orbitron, monospace)" }}>Propose Trade</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
            <span style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.1em" }}>With</span>
            <TeamLogo abbr={tradeTeam} size={24} />
            <select aria-label="Trade partner" value={tradeTeam} onChange={e => handleTeamChange(e.target.value)} style={{
              background: "var(--panel)", border: "1px solid var(--border)",
              color: "var(--text)", borderRadius: 6, padding: "4px 8px", fontSize: 11, outline: "none",
            }}>
              {allCpuTeams.map(t => {
                const info = cpuNextPickInfo(t);
                const pickLabel = info.round > 0
                  ? `  ·  next: #${info.pick} (R${info.round})`
                  : "  ·  no picks";
                return <option key={t} value={t}>{t} — {TEAM_NAMES[t]}{pickLabel}</option>;
              })}
            </select>
            <span style={{
              fontSize: 11, padding: "2px 8px", borderRadius: 4,
              background: "var(--tint)", border: `1px solid ${alpha(tierColor, 25)}`,
              color: tierColor, textTransform: "uppercase", letterSpacing: "0.1em",
            }}>{tierLabel}</span>
          </div>
          <button onClick={onClose} aria-label="Close" style={{
            width: 32, height: 32, borderRadius: "50%",
            background: "var(--tint)", border: "1px solid var(--border)",
            color: "var(--text3)", cursor: "pointer", fontSize: 16, fontWeight: 700,
            display: "flex", alignItems: "center", justifyContent: "center", marginLeft: 6,
          }}><CloseIcon /></button>
        </div>

        {/* ── 3-column body ── */}
        <div style={{ display: "flex", flex: 1, minHeight: 0, overflow: "hidden" }}>

          {/* YOU SEND */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", borderRight: "1px solid var(--border)" }}>
            <div style={{ padding: "10px 16px", borderBottom: "1px solid var(--border)", background: "var(--bg2)", flexShrink: 0 }}>
              <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.12em" }}>You Send</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: totalUserSide ? "#ff3d57" : "var(--text3)", marginTop: 2 }}>
                {totalUserSide === 0 ? "Select picks below" : `${totalUserSide} pick${totalUserSide !== 1 ? "s" : ""} selected`}
              </div>
            </div>
            <div style={{ flex: 1, overflowY: "auto" }}>
              {userAvail.length === 0
                ? <div style={{ padding: 16, textAlign: "center", color: "var(--text3)", fontSize: 11 }}>No current picks available</div>
                : userAvail.map(p => renderPick(p, userGiving.includes(p.pick), () => toggleCurrent(userGiving, setUserGiving, p.pick), "#ff3d57"))
              }
              {/* Future picks */}
              <div {...pressable(() => setShowFutures(v => !v))} aria-expanded={showFutures} style={{
                padding: "7px 16px", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "space-between",
                borderTop: "1px solid var(--border)",
                background: "rgba(255,215,0,0.04)",
              }}>
                <span style={{ fontSize: 11, color: "var(--gold)", textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: 700 }}>
                  Future Picks ({DRAFT_YEAR + 1}–{DRAFT_YEAR + 3})
                </span>
                <span style={{ fontSize: 11, color: "var(--text3)" }}>{showFutures ? "▲" : "▼"}</span>
              </div>
              {showFutures && userFutAvail.map(p => {
                const on = userFutures.includes(p.id);
                return (
                  <div key={p.id} {...pressable(() => toggleFuture(userFutures, setUserFutures, p.id))} aria-pressed={on} style={{
                    padding: "8px 16px", cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 10,
                    background: on ? "rgba(255,61,87,0.09)" : "transparent",
                    borderLeft: `2px solid ${on ? "#ff3d57" : "transparent"}`,
                    transition: "all 0.13s",
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: on ? "#ff3d57" : "var(--text2)", display: "flex", alignItems: "center", gap: 5 }}>
                        {p.year} R{p.round}
                        {p.originalTeam && <span style={{ fontSize: 11, color: "var(--text3)" }}>· orig. {p.originalTeam}</span>}
                      </div>
                      {p.note && <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{p.note}</div>}
                    </div>
                    <div style={{
                      width: 16, height: 16, borderRadius: 4, flexShrink: 0,
                      border: `1.5px solid ${on ? "#ff3d57" : "var(--border2)"}`,
                      background: on ? "#ff3d57" : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>{on && <span style={{ color: "#fff", fontSize: 11 }}>✓</span>}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CENTER — bar or offer button */}
          <div style={{
            width: 180, flexShrink: 0,
            display: "flex", flexDirection: "column", alignItems: "center",
            justifyContent: "center", gap: 16,
            padding: "20px 14px", background: "var(--bg)",
          }}>
            {!offered ? (
              /* Before offer: prompt */
              <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 14, alignItems: "center" }}>
                <div style={{ fontSize: 11, color: "var(--text3)", lineHeight: 1.5 }}>
                  Select picks on both sides, then send the offer.
                </div>
                <button
                  onClick={() => { if (canOffer) setOffered(true); }}
                  disabled={!canOffer}
                  style={{
                    padding: "10px 16px", borderRadius: 10, cursor: canOffer ? "pointer" : "not-allowed",
                    background: canOffer ? "rgba(255,215,0,0.12)" : "var(--tint)",
                    border: `1px solid ${canOffer ? "rgba(255,215,0,0.45)" : "var(--border)"}`,
                    color: canOffer ? "var(--gold)" : "var(--text3)",
                    fontSize: 11, fontWeight: 800,
                    textTransform: "uppercase", letterSpacing: "0.1em",
                    fontFamily: "var(--font-orbitron, monospace)",
                    opacity: canOffer ? 1 : 0.5,
                    transition: "all 0.2s",
                  }}
                >Offer Trade</button>
              </div>
            ) : (
              /* After offer: bar + result */
              <>
                <div style={{ position: "relative", width: 24, height: 160, background: "var(--tint)", borderRadius: 12, overflow: "hidden" }}>
                  <div style={{
                    position: "absolute", bottom: 0, left: 0, right: 0,
                    height: `${barPct}%`,
                    background: barColor,
                    borderRadius: 12,
                    transition: "height 0.45s cubic-bezier(0.34,1.56,0.64,1), background 0.3s",
                  }} />
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{
                    fontSize: 26, fontWeight: 900, lineHeight: 1,
                    color: barColor, fontFamily: "var(--font-orbitron, monospace)",
                    transition: "color 0.3s",
                  }}>{Math.round(barPct)}%</div>
                  <div style={{
                    fontSize: 11, fontWeight: 700, color: barColor,
                    textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 4,
                  }}>{barLabel}</div>
                </div>
                <button
                  onClick={() => setOffered(false)}
                  style={{
                    padding: "5px 12px", borderRadius: 6, cursor: "pointer",
                    background: "transparent", border: "1px solid var(--border)",
                    color: "var(--text3)", fontSize: 11,
                    textTransform: "uppercase", letterSpacing: "0.08em",
                  }}
                >Edit Offer</button>
              </>
            )}
          </div>

          {/* YOU RECEIVE */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", borderLeft: "1px solid var(--border)" }}>
            <div style={{ padding: "10px 16px", borderBottom: "1px solid var(--border)", background: "var(--bg2)", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <TeamLogo abbr={tradeTeam} size={20} />
              <div>
                <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.12em" }}>You Receive</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: totalCpuSide ? "var(--accent3)" : "var(--text3)", marginTop: 2 }}>
                  {totalCpuSide === 0 ? "Select picks below" : `${totalCpuSide} pick${totalCpuSide !== 1 ? "s" : ""} selected`}
                </div>
              </div>
            </div>
            <div style={{ flex: 1, overflowY: "auto" }}>
              {cpuAvail.length === 0
                ? <div style={{ padding: 16, textAlign: "center", color: "var(--text3)", fontSize: 11 }}>{tradeTeam} has no current picks remaining</div>
                : cpuAvail.map(p => renderPick(p, cpuGiving.includes(p.pick), () => toggleCurrent(cpuGiving, setCpuGiving, p.pick), "var(--accent3)"))
              }
              {/* Future picks */}
              <div {...pressable(() => setShowFutures(v => !v))} aria-expanded={showFutures} style={{
                padding: "7px 16px", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "space-between",
                borderTop: "1px solid var(--border)",
                background: "rgba(255,215,0,0.04)",
              }}>
                <span style={{ fontSize: 11, color: "var(--gold)", textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: 700 }}>
                  Future Picks ({DRAFT_YEAR + 1}–{DRAFT_YEAR + 3})
                </span>
                <span style={{ fontSize: 11, color: "var(--text3)" }}>{showFutures ? "▲" : "▼"}</span>
              </div>
              {showFutures && cpuFutAvail.map(p => {
                const on = cpuFutures.includes(p.id);
                return (
                  <div key={p.id} {...pressable(() => toggleFuture(cpuFutures, setCpuFutures, p.id))} aria-pressed={on} style={{
                    padding: "8px 16px", cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 10,
                    background: on ? "rgba(127,255,0,0.08)" : "transparent",
                    borderLeft: `2px solid ${on ? "var(--accent3)" : "transparent"}`,
                    transition: "all 0.13s",
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: on ? "var(--accent3)" : "var(--text2)", display: "flex", alignItems: "center", gap: 5 }}>
                        {p.year} R{p.round}
                        {p.originalTeam && <span style={{ fontSize: 11, color: "var(--text3)" }}>· orig. {p.originalTeam}</span>}
                      </div>
                      {p.note && <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{p.note}</div>}
                    </div>
                    <div style={{
                      width: 16, height: 16, borderRadius: 4, flexShrink: 0,
                      border: `1.5px solid ${on ? "var(--accent3)" : "var(--border2)"}`,
                      background: on ? "var(--accent3)" : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>{on && <span style={{ color: "#050810", fontSize: 11 }}>✓</span>}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div style={{
          padding: "11px 20px", borderTop: "1px solid var(--border)",
          background: "var(--bg2)",
          display: "flex", alignItems: "center", gap: 8, flexShrink: 0,
        }}>
          {suggestion && <div style={{ fontSize: 11, color: "var(--accent3)", flex: 1 }}>{suggestion}</div>}
          {!suggestion && <div style={{ flex: 1 }} />}

          {/* Make it work — only after offer shown */}
          {offered && (
            <button onClick={handleMakeItWork} disabled={accepted}
              style={{
                padding: "7px 14px", borderRadius: 7, cursor: accepted ? "not-allowed" : "pointer",
                background: "rgba(255,215,0,0.08)", border: "1px solid rgba(255,215,0,0.28)",
                color: "var(--gold)", fontSize: 11, fontWeight: 700,
                textTransform: "uppercase", letterSpacing: "0.08em",
                opacity: accepted ? 0.4 : 1,
              }}
            >Make This Work</button>
          )}

          <button onClick={onClose} style={{
            padding: "7px 16px", borderRadius: 7, cursor: "pointer",
            background: "rgba(255,61,87,0.07)", border: "1px solid rgba(255,61,87,0.25)",
            color: "var(--accent2)", fontSize: 11, fontWeight: 700,
            textTransform: "uppercase", letterSpacing: "0.08em",
          }}>Cancel</button>

          {/* Force Trade — always available once offer sent */}
          {offered && (
            <button onClick={() => onAccept(userGiving, cpuGiving, tradeTeam, userFutures, cpuFutures)}
              style={{
                padding: "7px 16px", borderRadius: 7, cursor: "pointer",
                background: "rgba(255,140,0,0.12)", border: "1px solid rgba(255,140,0,0.4)",
                color: "#ff8c00", fontSize: 11, fontWeight: 800,
                textTransform: "uppercase", letterSpacing: "0.08em",
                fontFamily: "var(--font-orbitron, monospace)",
              }}
            >Force Trade</button>
          )}

          {/* Accept Trade — only when bar hits 100 */}
          {offered && (
            <button onClick={() => { if (accepted) onAccept(userGiving, cpuGiving, tradeTeam, userFutures, cpuFutures); }}
              disabled={!accepted}
              style={{
                padding: "7px 20px", borderRadius: 7,
                cursor: accepted ? "pointer" : "not-allowed",
                background: accepted ? "var(--accent3)" : "var(--tint)",
                border: `1px solid ${accepted ? "var(--accent3)" : "var(--border)"}`,
                color: accepted ? "#050810" : "var(--text3)",
                fontSize: 11, fontWeight: 900,
                textTransform: "uppercase", letterSpacing: "0.1em",
                fontFamily: "var(--font-orbitron, monospace)",
                transition: "all 0.25s",
              }}
            >{accepted ? "Accept Trade" : "CPU Declined"}</button>
          )}

          {/* Before offer: primary CTA is Offer Trade */}
          {!offered && (
            <button onClick={() => { if (canOffer) setOffered(true); }} disabled={!canOffer}
              style={{
                padding: "7px 20px", borderRadius: 7,
                cursor: canOffer ? "pointer" : "not-allowed",
                background: canOffer ? "rgba(255,215,0,0.12)" : "var(--tint)",
                border: `1px solid ${canOffer ? "rgba(255,215,0,0.45)" : "var(--border)"}`,
                color: canOffer ? "var(--gold)" : "var(--text3)",
                fontSize: 11, fontWeight: 900,
                textTransform: "uppercase", letterSpacing: "0.1em",
                opacity: canOffer ? 1 : 0.5,
                fontFamily: "var(--font-orbitron, monospace)",
              }}
            >Offer Trade</button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MockDraftPage() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [allMode, setAllMode] = useState(false);
  const [rounds, setRounds] = useState(1);
  const [speed, setSpeed] = useState<"slow" | "normal" | "fast" | "lightspeed">("normal");
  const [randomness, setRandomness] = useState(75);
  const [teamNeedsSlider, setTeamNeedsSlider] = useState(75);

  const [picks, setPicks] = useState<DraftPick[]>([]);
  const [available, setAvailable] = useState<Prospect[]>([]);
  const [futures, setFutures] = useState<FuturePick[]>(FUTURE_PICKS);
  // New owners of traded picks from rounds this draft does not play out.
  const [laterOwners, setLaterOwners] = useState<Record<number, string>>({});
  const [searchQ, setSearchQ] = useState("");
  const [boardTab, setBoardTab] = useState<"board" | "mypicks">("board");
  const [posFilter, setPosFilter] = useState<"all" | "off" | "def" | "spec">("all");
  const [posSubFilter, setPosSubFilter] = useState<string | null>(null);
  const [resultsTab, setResultsTab] = useState<"mypicks" | "full">("mypicks");
  const [showGrades, setShowGrades] = useState(true);
  const [showResults, setShowResults] = useState(false);
  const [previewProspect, setPreviewProspect] = useState<Prospect | null>(null);
  const [paused, setPaused] = useState(false);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [mobileDraftTab, setMobileDraftTab] = useState<"board" | "pick">("board");

  // Auto-scroll left panel to current pick when it's the user's turn
  const currentPickRowRef = useRef<HTMLDivElement>(null);
  const leftPanelRef = useRef<HTMLDivElement>(null);

  const userTeams = allMode ? ALL_ABBRS : selectedTeams;
  const canEnter = userTeams.length > 0;

  const currentPickIdx = picks.findIndex((p) => p.prospect === null);
  const isDraftComplete = picks.length > 0 && currentPickIdx === -1;
  const currentPick = currentPickIdx !== -1 ? picks[currentPickIdx] : null;
  const isUserTurn = currentPick ? userTeams.includes(currentPick.teamAbbr) : false;

  const makePickForSlot = (slotIdx: number, prospect: Prospect) => {
    setPicks((prev) => {
      const next = [...prev];
      next[slotIdx] = { ...next[slotIdx], prospect };
      return next;
    });
    setAvailable((prev) => prev.filter((p) => p.id !== prospect.id));
  };

  const cpuChoice = (pick: DraftPick, pool: Prospect[]) =>
    pick.pick === 1 ? pickFirstOverall(pool) : simulateCpuPick(pick.teamAbbr, pool, teamNeedsSlider, 100 - randomness);

  const autoPick = () => {
    if (!currentPick || available.length === 0) return;
    const chosen = simulateCpuPick(currentPick.teamAbbr, available, teamNeedsSlider, 100 - randomness);
    if (chosen) makePickForSlot(currentPickIdx, chosen);
  };

  // Simulate every CPU pick up to the user's next turn at once.
  const skipToMyPick = () => {
    let avail = [...available];
    const next = [...picks];
    for (let i = currentPickIdx; i !== -1 && i < next.length && avail.length > 0; i++) {
      if (next[i].prospect) continue;
      if (userTeams.includes(next[i].teamAbbr)) break;
      const chosen = cpuChoice(next[i], avail);
      if (!chosen) break;
      next[i] = { ...next[i], prospect: chosen };
      avail = avail.filter((p) => p.id !== chosen.id);
    }
    setPicks(next);
    setAvailable(avail);
  };

  // ── localStorage persistence ──────────────────────────────────────────────
  const LS_KEY = "dg_mock_v1";

  // Restore saved draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as {
        picks: DraftPick[];
        selectedTeams: string[];
        allMode: boolean;
        rounds: number;
        futures?: FuturePick[];
        laterOwners?: Record<number, string>;
      };
      if (!data.picks?.length) return;
      const takenIds = new Set(
        data.picks.filter((p) => p.prospect).map((p) => p.prospect!.id)
      );
      const restoredAvailable = SEED_PROSPECTS.filter((p) => !takenIds.has(p.id));
      setPicks(data.picks);
      setAvailable(restoredAvailable);
      setSelectedTeams(data.selectedTeams ?? []);
      setAllMode(data.allMode ?? false);
      setRounds(data.rounds ?? 1);
      if (data.futures) setFutures(data.futures);
      if (data.laterOwners) setLaterOwners(data.laterOwners);
      setPhase("draft");
    } catch {}
  }, []);

  // Save whenever picks change during a draft
  useEffect(() => {
    if (phase !== "draft" || picks.length === 0) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ picks, selectedTeams, allMode, rounds, futures, laterOwners }));
    } catch {}
  }, [picks, phase, selectedTeams, allMode, rounds, futures, laterOwners]);

  // Auto-show results when draft completes
  useEffect(() => {
    if (isDraftComplete) setShowResults(true);
  }, [isDraftComplete]);

  // Auto-simulate CPU picks
  useEffect(() => {
    if (phase !== "draft" || isDraftComplete || isUserTurn || currentPickIdx === -1 || paused) {
      return;
    }
    const delay = speed === "slow" ? 1200 : speed === "normal" ? 300 : speed === "fast" ? 50 : 8;

    const timer = setTimeout(() => {
      if (available.length === 0) return;
      const chosen = cpuChoice(picks[currentPickIdx], available);
      if (chosen) makePickForSlot(currentPickIdx, chosen);
    }, delay);

    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picks, available, phase, speed, teamNeedsSlider, randomness, paused]);

  // Scroll left panel to current pick when it's the user's turn
  useEffect(() => {
    if (!isUserTurn || !currentPickRowRef.current || !leftPanelRef.current) return;
    const row = currentPickRowRef.current;
    const panel = leftPanelRef.current;
    const rowTop = row.offsetTop;
    const panelHeight = panel.clientHeight;
    panel.scrollTo({ top: rowTop - panelHeight / 2 + row.clientHeight / 2, behavior: "smooth" });
  }, [isUserTurn, currentPickIdx]);

  const enterDraft = () => {
    setPicks(buildPicks(rounds));
    setFutures(FUTURE_PICKS);
    setLaterOwners({});
    setAvailable([...SEED_PROSPECTS]);
    setPhase("draft");
  };

  const resetDraft = () => {
    try { localStorage.removeItem(LS_KEY); } catch {}
    setPhase("setup");
    setPicks([]);
    setAvailable([]);
    setSearchQ("");
    setPaused(false);
    setShowResults(false);
  };

  const handleTradeAccept = (userGiving: number[], cpuGiving: number[], cpuTeam: string, userFutures: string[], cpuFutures: string[]) => {
    // Determine which user team receives incoming picks (first user team that is giving)
    const givingTeam =
      tradeInventory.find(p => userGiving.includes(p.pick) && userTeams.includes(p.teamAbbr))?.teamAbbr
      ?? futures.find(f => userFutures.includes(f.id))?.teamAbbr
      ?? userTeams[0];

    // Picks that exist in the current simulation
    const simPickNums = new Set(picks.map(p => p.pick));

    // For picks already in simulation: reassign team
    const updatedPicks = picks.map(pick => {
      if (userGiving.includes(pick.pick)) return { ...pick, teamAbbr: cpuTeam, via: pick.teamAbbr };
      if (cpuGiving.includes(pick.pick)) return { ...pick, teamAbbr: givingTeam, via: pick.teamAbbr };
      return pick;
    });

    // For picks NOT in simulation (e.g. user trading R2/R3 in a 1-round draft):
    // inject them into the picks list so they appear on the board
    const extraPicks: DraftPick[] = [];
    for (const pickNum of cpuGiving) {
      if (!simPickNums.has(pickNum)) {
        const fullPick = tradeInventory.find(p => p.pick === pickNum);
        if (fullPick) extraPicks.push({ ...fullPick, teamAbbr: givingTeam, via: fullPick.teamAbbr, prospect: null });
      }
    }
    // Sort all picks together by pick number
    const merged = [...updatedPicks, ...extraPicks].sort((a, b) => a.pick - b.pick);

    setPicks(merged);
    setLaterOwners((prev) => {
      const next = { ...prev };
      for (const pickNum of userGiving) if (!simPickNums.has(pickNum)) next[pickNum] = cpuTeam;
      return next;
    });
    setFutures((prev) => prev.map((f) => {
      const holder = userFutures.includes(f.id) ? cpuTeam : cpuFutures.includes(f.id) ? givingTeam : null;
      if (!holder) return f;
      return { ...f, teamAbbr: holder, originalTeam: f.originalTeam ?? f.teamAbbr };
    }));
    setTradeOpen(false);
  };

  const toggleTeam = (abbr: string) => {
    setSelectedTeams((prev) => {
      const next = prev.includes(abbr) ? prev.filter((a) => a !== abbr) : [...prev, abbr];
      if (next.length === ALL_ABBRS.length) setAllMode(true);
      else setAllMode(false);
      return next;
    });
  };

  const toggleAll = () => {
    if (allMode) { setAllMode(false); setSelectedTeams([]); }
    else { setAllMode(true); setSelectedTeams([...ALL_ABBRS]); }
  };

  const toggleConference = (conf: "AFC" | "NFC") => {
    if (allMode) return;
    const confTeams = (conf === "AFC" ? AFC_DIVS : NFC_DIVS).flatMap((d) => d.teams);
    const allSelected = confTeams.every((t) => selectedTeams.includes(t));
    if (allSelected) {
      setSelectedTeams((prev) => { setAllMode(false); return prev.filter((t) => !confTeams.includes(t)); });
    } else {
      setSelectedTeams((prev) => {
        const next = [...prev, ...confTeams.filter((t) => !prev.includes(t))];
        if (next.length === ALL_ABBRS.length) setAllMode(true);
        return next;
      });
    }
  };

  const OFFENSE_POS = ["QB","RB","WR","TE","OT","IOL"];
  const DEFENSE_POS = ["EDGE","DL","LB","CB","S"];
  const SPEC_POS    = ["K","P"];

  const filteredAvailable = available.filter((p) => {
    const matchesSearch = !searchQ ||
      p.name.toLowerCase().includes(searchQ.toLowerCase()) ||
      p.position.toLowerCase().includes(searchQ.toLowerCase()) ||
      p.school.toLowerCase().includes(searchQ.toLowerCase());
    const matchesPos =
      posSubFilter ? p.position === posSubFilter :
      posFilter === "all" ? true :
      posFilter === "off" ? OFFENSE_POS.includes(p.position) :
      posFilter === "def" ? DEFENSE_POS.includes(p.position) :
      SPEC_POS.includes(p.position);
    return matchesSearch && matchesPos;
  });

  // All seven rounds, with any traded picks shown under their current holder.
  const holders = new Map(picks.map((p) => [p.pick, p]));
  const tradeInventory = buildPicks(7).map((p) => {
    const owner = laterOwners[p.pick];
    return holders.get(p.pick) ?? (owner ? { ...p, teamAbbr: owner, via: p.teamAbbr } : p);
  });

  const report = useScoutingReport(previewProspect?.id);
  useEscapeKey(previewProspect !== null, () => setPreviewProspect(null));

  const myPicks = picks.filter((p) => p.prospect && userTeams.includes(p.teamAbbr));

  // ── SETUP SCREEN ──────────────────────────────────────────────────────────
  if (phase === "setup") {
    return (
      <div className="min-h-screen" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>
        <div
          className="px-4 md:px-8 py-5 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="text-[11px] uppercase tracking-widest mb-1" style={{ color: "var(--accent3)", letterSpacing: "0.15em" }}>
            Interactive Tool
          </div>
          <h1 className="text-3xl font-black" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>
            Mock Draft <span style={{ color: "var(--accent3)" }}>Simulator</span>
          </h1>
        </div>

        <div className="flex flex-col md:flex-row gap-6 p-4 md:p-8" style={{ minHeight: "calc(100vh - 120px)" }}>
          {/* Team selection */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-xs uppercase tracking-widest font-semibold" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>
                  Select Your Team(s)
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: "var(--text3)" }}>
                  {allMode ? "All 32 teams selected" : selectedTeams.length === 0 ? "No team selected" : `${selectedTeams.length} team${selectedTeams.length !== 1 ? "s" : ""} selected`}
                </div>
              </div>
              <button
                onClick={toggleAll}
                className="flex items-center gap-2 px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider transition"
                style={{
                  background: allMode ? "rgba(0,229,255,0.15)" : "var(--tint)",
                  border: `1px solid ${allMode ? "rgba(0,229,255,0.4)" : "var(--border)"}`,
                  color: allMode ? "var(--accent)" : "var(--text3)",
                  letterSpacing: "0.1em",
                }}
              >
                <span className="w-8 h-4 rounded-full relative transition inline-block flex-shrink-0" style={{ background: allMode ? "var(--accent)" : "var(--border2)" }}>
                  <span className="absolute top-0.5 w-3 h-3 rounded-full transition" style={{ background: "#fff", left: allMode ? "calc(100% - 14px)" : "2px" }} />
                </span>
                All
              </button>
            </div>

            <div className="grid grid-cols-2 gap-5">
              {/* AFC */}
              <div>
                <button onClick={() => toggleConference("AFC")}
                  className="w-full text-center text-xs font-black uppercase tracking-widest py-2 rounded-t mb-3 transition"
                  style={{
                    background: AFC_DIVS.flatMap(d => d.teams).every(t => selectedTeams.includes(t) || allMode) ? "rgba(220,40,40,0.25)" : "rgba(220,40,40,0.12)",
                    border: "1px solid rgba(220,40,40,0.25)", color: "#e05050",
                    fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.15em",
                    cursor: allMode ? "default" : "pointer",
                  }}>
                  AFC
                </button>
                <div className="space-y-4">
                  {AFC_DIVS.map(({ div, teams }) => (
                    <div key={div}>
                      <div className="text-[11px] uppercase tracking-widest mb-1.5 px-1" style={{ color: "var(--text3)" }}>{div}</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {teams.map((abbr) => {
                          const active = selectedTeams.includes(abbr) || allMode;
                          return (
                            <button key={abbr} onClick={() => !allMode && toggleTeam(abbr)}
                              title={TEAM_NAMES[abbr]}
                              className="flex flex-col items-center justify-center p-2 rounded-lg transition duration-150"
                              style={{
                                background: active ? "rgba(0,229,255,0.12)" : "var(--panel)",
                                border: `2px solid ${active ? "rgba(0,229,255,0.5)" : "var(--border)"}`,
                                cursor: allMode ? "default" : "pointer",
                                minHeight: 52,
                              }}>
                              <TeamLogo abbr={abbr} size={32} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* NFC */}
              <div>
                <button onClick={() => toggleConference("NFC")}
                  className="w-full text-center text-xs font-black uppercase tracking-widest py-2 rounded-t mb-3 transition"
                  style={{
                    background: NFC_DIVS.flatMap(d => d.teams).every(t => selectedTeams.includes(t) || allMode) ? "rgba(30,60,180,0.28)" : "rgba(30,60,180,0.12)",
                    border: "1px solid rgba(30,60,180,0.3)", color: "#6080e0",
                    fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.15em",
                    cursor: allMode ? "default" : "pointer",
                  }}>
                  NFC
                </button>
                <div className="space-y-4">
                  {NFC_DIVS.map(({ div, teams }) => (
                    <div key={div}>
                      <div className="text-[11px] uppercase tracking-widest mb-1.5 px-1" style={{ color: "var(--text3)" }}>{div}</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {teams.map((abbr) => {
                          const active = selectedTeams.includes(abbr) || allMode;
                          return (
                            <button key={abbr} onClick={() => !allMode && toggleTeam(abbr)}
                              title={TEAM_NAMES[abbr]}
                              className="flex flex-col items-center justify-center p-2 rounded-lg transition duration-150"
                              style={{
                                background: active ? "rgba(0,229,255,0.12)" : "var(--panel)",
                                border: `2px solid ${active ? "rgba(0,229,255,0.5)" : "var(--border)"}`,
                                cursor: allMode ? "default" : "pointer",
                                minHeight: 52,
                              }}>
                              <TeamLogo abbr={abbr} size={32} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Settings panel */}
          <div className="w-full md:w-72 flex-shrink-0">
            <div className="rounded-xl p-6 space-y-5" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
              <div className="text-sm font-black uppercase tracking-widest" style={{ color: "var(--text)", fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.1em" }}>
                Draft Settings
              </div>

              {/* Rounds */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text2)", letterSpacing: "0.1em" }}>Rounds</div>
                <div className="flex gap-1.5">
                  {[1,2,3,4,5,6,7].map((r) => (
                    <button key={r} onClick={() => setRounds(r)}
                      className="w-9 h-9 rounded-lg text-sm font-bold transition"
                      style={{
                        background: rounds === r ? "var(--accent)" : "var(--bg2)",
                        border: `1px solid ${rounds === r ? "var(--accent)" : "var(--border)"}`,
                        color: rounds === r ? "#050810" : "var(--text2)",
                        fontFamily: "var(--font-space-mono, monospace)",
                      }}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text2)", letterSpacing: "0.1em" }}>Draft Speed</div>
                <div className="flex gap-2">
                  {(["slow","normal","fast","lightspeed"] as const).map((s) => (
                    <button key={s} onClick={() => setSpeed(s)}
                      className="flex-auto px-1.5 py-2 rounded-lg text-xs font-semibold capitalize transition"
                      style={{
                        background: speed === s ? (s === "lightspeed" ? "rgba(255,215,0,0.12)" : "rgba(0,229,255,0.12)") : "var(--bg2)",
                        border: `1px solid ${speed === s ? (s === "lightspeed" ? "rgba(255,215,0,0.5)" : "rgba(0,229,255,0.4)") : "var(--border)"}`,
                        color: speed === s ? (s === "lightspeed" ? "var(--gold)" : "var(--accent)") : "var(--text3)",
                        letterSpacing: "0.06em",
                      }}>
                      {s === "lightspeed" ? "Lightspeed" : s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Randomness slider */}
              <SliderInput
                label="Randomness"
                leftLabel="Chaotic"
                rightLabel="Predictable"
                value={randomness}
                onChange={setRandomness}
                color="var(--accent2)"
              />

              {/* Team needs slider */}
              <SliderInput
                label="Team Needs"
                leftLabel="Best Player"
                rightLabel="Need-Based"
                value={teamNeedsSlider}
                onChange={setTeamNeedsSlider}
                color="var(--accent)"
              />

              {/* Summary */}
              <div className="rounded-lg px-4 py-3 space-y-1.5" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
                {[
                  { label: "Teams", value: allMode ? "All 32" : selectedTeams.length > 0 ? selectedTeams.slice(0,4).join(", ") + (selectedTeams.length > 4 ? ` +${selectedTeams.length - 4}` : "") : "None" },
                  { label: "Rounds", value: String(rounds) },
                  { label: "Total Picks", value: String(buildPicks(rounds).length) },
                  { label: "Speed", value: speed === "lightspeed" ? "Lightspeed" : speed.charAt(0).toUpperCase() + speed.slice(1) },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-center">
                    <span className="text-[11px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>{label}</span>
                    <span className="text-[11px] font-bold" style={{ color: "var(--text2)", fontFamily: "var(--font-space-mono, monospace)" }}>{value}</span>
                  </div>
                ))}
              </div>

              {/* Enter button */}
              <button
                onClick={enterDraft}
                disabled={!canEnter}
                className="w-full py-3 rounded-xl font-black uppercase tracking-widest transition duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: canEnter ? "var(--accent3)" : "var(--bg2)",
                  border: `1px solid ${canEnter ? "var(--accent3)" : "var(--border)"}`,
                  color: canEnter ? "#050810" : "var(--text3)",
                  fontFamily: "var(--font-orbitron, monospace)",
                  fontSize: "12px",
                  letterSpacing: "0.12em",
                }}>
                Enter Draft
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── RESULTS SCREEN ───────────────────────────────────────────────────────
  const completedCount = picks.filter((p) => p.prospect !== null).length;
  const totalPicks = picks.length;

  if (isDraftComplete && showResults) {
    const allProspects = SEED_PROSPECTS;
    // Grade every user pick
    const myPicksScored: ScoredPick[] = picks
      .filter((pk) => pk.prospect && userTeams.includes(pk.teamAbbr))
      .map((pk) => gradePick(pk, picks, allProspects));

    const overallScore = myPicksScored.length > 0
      ? myPicksScored.reduce((s, sp) => s + sp.score, 0) / myPicksScored.length
      : 50;
    const overallGrade = scoreToGrade(overallScore);
    const overallColor = gradeColor(overallGrade);

    return (
      <div style={{ fontFamily: "var(--font-barlow, sans-serif)", minHeight: "calc(100vh - 56px)", display: "flex", flexDirection: "column" }}>
        {/* Results header */}
        <div className="px-6 py-3 border-b flex items-center gap-4 flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
          {/* Tabs */}
          <div className="flex gap-1">
            {(allMode ? ["full"] : ["mypicks", "full"] as const).map((tab) => (
              <button key={tab} onClick={() => setResultsTab(tab as "mypicks" | "full")}
                className="px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition"
                style={{
                  background: (allMode ? "full" : resultsTab) === tab ? "rgba(0,229,255,0.12)" : "transparent",
                  border: `1px solid ${(allMode ? "full" : resultsTab) === tab ? "rgba(0,229,255,0.35)" : "var(--border)"}`,
                  color: (allMode ? "full" : resultsTab) === tab ? "var(--accent)" : "var(--text3)",
                  letterSpacing: "0.1em",
                }}>
                {tab === "mypicks" ? "My Draft" : "Full Results"}
              </button>
            ))}
          </div>
          <button onClick={() => setShowResults(false)}
            className="px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition"
            style={{ background: "rgba(0,229,255,0.07)", border: "1px solid rgba(0,229,255,0.2)", color: "var(--accent)", letterSpacing: "0.08em" }}>
            ◀ Board
          </button>
          <div className="flex-1" />
          {/* Grades toggle */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-widest font-bold" style={{ color: showGrades ? "var(--accent)" : "var(--text3)", letterSpacing: "0.12em" }}>
              Grades
            </span>
            <button
              onClick={() => setShowGrades((v) => !v)}
              className="relative transition"
              style={{
                width: 36, height: 20, borderRadius: 10,
                background: showGrades ? "rgba(0,229,255,0.25)" : "var(--bg3, #1a1a2e)",
                border: `1px solid ${showGrades ? "rgba(0,229,255,0.5)" : "var(--border)"}`,
                flexShrink: 0,
              }}
            >
              <span style={{
                position: "absolute", top: 2,
                left: showGrades ? 18 : 2,
                width: 14, height: 14, borderRadius: "50%",
                background: showGrades ? "var(--accent)" : "var(--text3)",
                transition: "left 0.2s",
              }} />
            </button>
          </div>
          <button onClick={resetDraft}
            className="px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition"
            style={{ background: "rgba(255,61,87,0.08)", border: "1px solid rgba(255,61,87,0.25)", color: "var(--accent2)", letterSpacing: "0.08em" }}>
            Restart
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6" style={{ scrollbarWidth: "thin" }}>
          {!allMode && resultsTab === "mypicks" ? (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Overall grade card */}
              {myPicksScored.length > 0 && (
                <div className="rounded-xl overflow-hidden" style={{ border: showGrades ? `1px solid ${alpha(overallColor, 25)}` : "1px solid var(--border)" }}>
                  {/* Team header */}
                  <div className="px-5 py-3 flex items-center gap-3"
                    style={{ background: showGrades ? alpha(overallColor, 7) : "var(--bg2)", borderBottom: showGrades ? `1px solid ${alpha(overallColor, 19)}` : "1px solid var(--border)" }}>
                    <div className="flex gap-2 items-center flex-wrap">
                      {userTeams.slice(0, 8).map((abbr) => (
                        <TeamLogo key={abbr} abbr={abbr} size={28} />
                      ))}
                      {userTeams.length > 8 && <span className="text-xs" style={{ color: "var(--text3)" }}>+{userTeams.length - 8} more</span>}
                    </div>
                    <div className="flex-1" />
                    <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "var(--text3)", fontFamily: "var(--font-orbitron, monospace)" }}>
                      {rounds}R Mock Draft
                    </span>
                  </div>
                  {/* Overall grade banner */}
                  {showGrades && (
                    <div className="px-5 py-4 flex items-center justify-between"
                      style={{ background: alpha(overallColor, 9), borderBottom: `1px solid ${alpha(overallColor, 15)}` }}>
                      <span className="text-sm font-black uppercase tracking-widest"
                        style={{ color: overallColor, fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.15em" }}>
                        Overall Draft Grade
                      </span>
                      <span className="text-4xl font-black" style={{ color: overallColor, fontFamily: "var(--font-orbitron, monospace)" }}>
                        {overallGrade}
                      </span>
                    </div>
                  )}
                  {/* Individual picks */}
                  <div>
                    {myPicksScored.map((sp, i) => (
                      <div key={sp.pick.pick}
                        className="flex items-center gap-4 px-5 py-3 border-b transition"
                        style={{ borderColor: "var(--border)", background: i % 2 === 0 ? "var(--tint)" : "transparent" }}>
                        {/* Pick # */}
                        <div className="flex-shrink-0 w-16 text-center">
                          <div className="text-[11px] uppercase tracking-wider mb-0.5" style={{ color: "var(--text3)" }}>Pick</div>
                          <div className="text-sm font-black" style={{ color: sp.pick.round === 1 && sp.pick.pick <= 10 ? "var(--gold)" : "var(--text2)", fontFamily: "var(--font-space-mono, monospace)" }}>
                            {sp.pick.round}.{sp.pick.pick}
                          </div>
                        </div>
                        {/* Team logo */}
                        <TeamLogo abbr={sp.pick.teamAbbr} size={30} />
                        {/* Position badge */}
                        <PositionBadge position={sp.pick.prospect!.position} size="sm" />
                        {/* Player info */}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold truncate" style={{ color: "var(--text)" }}>
                            {sp.pick.prospect!.name}
                          </div>
                          <div className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text3)" }}>
                            <CollegeLogo school={sp.pick.prospect!.school} size={12} />
                            {sp.pick.prospect!.school} · Rank #{sp.pick.prospect!.overall_rank}
                          </div>
                        </div>
                        {/* Value label */}
                        {showGrades && (
                          <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded flex-shrink-0 hidden sm:block"
                            style={{
                              background: alpha(sp.gradeColor, 8),
                              border: `1px solid ${alpha(sp.gradeColor, 21)}`,
                              color: sp.gradeColor,
                              letterSpacing: "0.06em",
                            }}>
                            {sp.label}
                          </span>
                        )}
                        {/* Grade */}
                        {showGrades && (
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <div className="w-1 h-8 rounded-full" style={{ background: sp.gradeColor }} />
                            <span className="text-xl font-black w-8 text-center"
                              style={{ color: sp.gradeColor, fontFamily: "var(--font-orbitron, monospace)" }}>
                              {sp.grade}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {myPicksScored.length === 0 && (
                <div className="text-center py-16">
                  <div className="text-sm" style={{ color: "var(--text3)" }}>No picks to grade — try selecting a team next time.</div>
                </div>
              )}
            </div>
          ) : (
            // Full results — all picks
            <div className="max-w-3xl mx-auto">
              <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
                {Array.from({ length: rounds }, (_, r) => r + 1).map((round) => {
                  const roundPicks = picks.filter((p) => p.round === round && p.prospect);
                  if (roundPicks.length === 0) return null;
                  return (
                    <div key={round}>
                      <div className="px-5 py-2 text-[11px] uppercase tracking-widest font-bold flex items-center gap-2 sticky top-0"
                        style={{ background: "var(--bg)", borderBottom: "1px solid var(--border)", color: "var(--text3)", letterSpacing: "0.12em" }}>
                        <div className="w-1 h-3 rounded-full" style={{ background: "var(--accent3)" }} />
                        Round {round}
                      </div>
                      {roundPicks.map((pk, i) => {
                        const isUser = userTeams.includes(pk.teamAbbr);
                        const sp = isUser ? gradePick(pk, picks, allProspects) : null;
                        return (
                          <div key={pk.pick}
                            className="flex items-center gap-3 px-5 py-2.5 border-b"
                            style={{
                              borderColor: "var(--border)",
                              background: isUser ? "rgba(0,229,255,0.03)" : i % 2 === 0 ? "var(--tint)" : "transparent",
                              borderLeft: isUser ? "2px solid rgba(0,229,255,0.3)" : "2px solid transparent",
                            }}>
                            <span className="w-7 text-[11px] font-bold text-center flex-shrink-0"
                              style={{ color: round === 1 && pk.pick <= 10 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                              {pk.pick}
                            </span>
                            <TeamLogo abbr={pk.teamAbbr} size={22} />
                            <PositionBadge position={pk.prospect!.position} size="sm" />
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold truncate" style={{ color: isUser ? "var(--accent)" : "var(--text)" }}>
                                {pk.prospect!.name}
                              </div>
                              <div className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text3)" }}>
                                <CollegeLogo school={pk.prospect!.school} size={11} />
                                {pk.prospect!.school}
                              </div>
                            </div>
                            {sp && showGrades && (
                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <div className="w-0.5 h-6 rounded-full" style={{ background: sp.gradeColor }} />
                                <span className="text-sm font-black w-7 text-right"
                                  style={{ color: sp.gradeColor, fontFamily: "var(--font-orbitron, monospace)" }}>
                                  {sp.grade}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── DRAFT BOARD ───────────────────────────────────────────────────────────

  return (
    <div style={{ fontFamily: "var(--font-barlow, sans-serif)", height: "calc(100vh - 56px)", display: "flex", flexDirection: "column" }}>

      {/* Slim progress header */}
      <div className="px-6 py-2.5 border-b flex items-center gap-5 flex-shrink-0"
        style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
        <div className="flex-shrink-0">
          <span className="text-[11px] uppercase tracking-widest font-bold" style={{ color: "var(--accent3)", fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.12em" }}>
            {rounds}R Mock Draft
          </span>
        </div>
        <div className="flex-1">
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
            <div className="h-full rounded-full transition duration-300"
              style={{ width: `${(completedCount / totalPicks) * 100}%`, background: "var(--accent3)" }} />
          </div>
        </div>
        <span className="text-[11px] flex-shrink-0" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
          {isDraftComplete ? "Complete" : `${completedCount + 1} / ${totalPicks}`}
        </span>
      </div>

      {/* ── MOBILE LAYOUT ── */}
      <div className="flex md:hidden flex-col flex-1 overflow-hidden">
        {/* Mobile tab bar */}
        <div className="flex border-b flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
          {([
            { key: "board", label: "Draft Board" },
            { key: "pick",  label: isUserTurn ? "Make Pick" : "Available" },
          ] as const).map(({ key, label }) => (
            <button key={key} onClick={() => setMobileDraftTab(key)}
              className="flex-1 py-3 text-xs font-bold uppercase tracking-wider transition"
              style={{
                color: mobileDraftTab === key ? (key === "pick" && isUserTurn ? "var(--accent3)" : "var(--accent)") : "var(--text3)",
                borderBottom: mobileDraftTab === key ? `2px solid ${key === "pick" && isUserTurn ? "var(--accent3)" : "var(--accent)"}` : "2px solid transparent",
                background: mobileDraftTab === key && key === "pick" && isUserTurn ? "rgba(127,255,0,0.04)" : "transparent",
                letterSpacing: "0.1em",
                fontFamily: "var(--font-barlow, sans-serif)",
              }}>
              {label}
            </button>
          ))}
        </div>

        {mobileDraftTab === "board" ? (
          /* Draft board tab */
          <div className="flex flex-col flex-1 overflow-hidden" style={{ background: "var(--bg2)" }}>
            {/* Sub-tabs: Board / My Picks */}
            <div className="flex border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
              {(["board","mypicks"] as const).map((tab) => (
                <button key={tab} onClick={() => setBoardTab(tab)}
                  className="flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider transition"
                  style={{
                    color: boardTab === tab ? "var(--accent)" : "var(--text3)",
                    borderBottom: boardTab === tab ? "2px solid var(--accent)" : "2px solid transparent",
                    background: "transparent", letterSpacing: "0.08em",
                  }}>
                  {tab === "board" ? "All Picks" : "My Picks"}
                </button>
              ))}
            </div>
            {/* Current pick banner */}
            {currentPick && !isDraftComplete && (
              <div className="flex items-center gap-3 px-4 py-2.5 flex-shrink-0 border-b"
                style={{
                  borderColor: "var(--border)",
                  background: isUserTurn ? "rgba(127,255,0,0.06)" : "var(--bg)",
                }}>
                <TeamLogo abbr={currentPick.teamAbbr} size={28} />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>On the Clock</div>
                  <div className="text-xs font-bold truncate" style={{ color: isUserTurn ? "var(--accent3)" : "var(--text)" }}>
                    {isUserTurn ? "Your Pick!" : TEAM_NAMES[currentPick.teamAbbr]}
                  </div>
                </div>
                <span className="text-[11px] font-bold" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                  R{currentPick.round} · #{currentPick.pick}
                </span>
                {isUserTurn && (
                  <button onClick={() => setMobileDraftTab("pick")}
                    className="px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider"
                    style={{ background: "rgba(127,255,0,0.15)", border: "1px solid rgba(127,255,0,0.4)", color: "var(--accent3)", letterSpacing: "0.06em" }}>
                    Pick →
                  </button>
                )}
              </div>
            )}
            <div ref={leftPanelRef} className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
              {boardTab === "board" ? (
                Array.from({ length: rounds }, (_, r) => r + 1).map((round) => {
                  const roundPicks = picks.filter((p) => p.round === round);
                  return (
                    <div key={round}>
                      <div className="px-4 py-2 text-[11px] uppercase tracking-widest font-bold flex items-center gap-2"
                        style={{ color: "var(--text3)", background: "var(--bg)", borderBottom: "1px solid var(--border)", letterSpacing: "0.12em" }}>
                        <div className="w-1 h-3 rounded-full" style={{ background: "var(--accent3)" }} />
                        Round {round}
                      </div>
                      {roundPicks.map((pick) => {
                        const idx = picks.indexOf(pick);
                        const isCurrent = idx === currentPickIdx && !isDraftComplete;
                        const isUser = userTeams.includes(pick.teamAbbr);
                        return (
                          <div key={pick.pick}
                            className="flex items-center gap-3 px-4 py-2.5 border-b transition"
                            style={{
                              borderColor: "var(--border)",
                              background: isCurrent ? (isUserTurn ? "rgba(127,255,0,0.06)" : "var(--tint)") : "transparent",
                              borderLeft: isCurrent ? `2px solid ${isUserTurn ? "var(--accent3)" : "var(--border2)"}` : "2px solid transparent",
                            }}>
                            <span className="w-6 text-[11px] font-bold text-center flex-shrink-0"
                              style={{ color: round === 1 && pick.pick <= 10 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                              {pick.pick}
                            </span>
                            <div className="w-6 h-6 flex-shrink-0 flex items-center justify-center">
                              <TeamLogo abbr={pick.teamAbbr} size={22} />
                            </div>
                            <div className="flex-1 min-w-0">
                              {pick.prospect ? (
                                <div className="flex items-center gap-1.5">
                                  <PositionBadge position={pick.prospect.position} size="sm" />
                                  <span className="text-xs font-semibold truncate" style={{ color: isUser ? "var(--accent)" : "var(--text)" }}>{pick.prospect.name}</span>
                                </div>
                              ) : isCurrent && isUserTurn ? (
                                <span className="text-xs italic" style={{ color: "var(--accent3)" }}>Your pick…</span>
                              ) : isCurrent ? (
                                <span className="text-xs italic" style={{ color: "var(--text3)" }}>Simulating…</span>
                              ) : (
                                <span className="text-xs truncate" style={{ color: "var(--text3)" }}>{TEAM_NAMES[pick.teamAbbr]}</span>
                              )}
                            </div>
                            {pick.via && !pick.prospect && (
                              <span className="text-[11px] font-bold flex-shrink-0 px-1.5 py-0.5 rounded"
                                style={{
                                  color: pick.via === "COMP" ? "var(--gold)" : "var(--text3)",
                                  background: pick.via === "COMP" ? "rgba(255,215,0,0.08)" : "var(--tint)",
                                  border: `1px solid ${pick.via === "COMP" ? "rgba(255,215,0,0.2)" : "var(--border)"}`,
                                  fontFamily: "var(--font-space-mono, monospace)",
                                }}>
                                {pick.via === "COMP" ? "COMP" : `via ${pick.via}`}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })
              ) : (
                myPicks.length === 0 ? (
                  <div className="flex items-center justify-center h-32">
                    <span className="text-xs italic" style={{ color: "var(--text3)" }}>No picks yet</span>
                  </div>
                ) : (
                  myPicks.map((pick) => (
                    <div key={pick.pick} className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
                      <span className="text-[11px] font-bold w-8 text-center flex-shrink-0"
                        style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                        R{pick.round}.{pick.pick}
                      </span>
                      <TeamLogo abbr={pick.teamAbbr} size={22} />
                      <div className="flex-1 min-w-0">
                        {pick.prospect && (
                          <>
                            <div className="flex items-center gap-1.5">
                              <PositionBadge position={pick.prospect.position} size="sm" />
                              <span className="text-xs font-semibold truncate" style={{ color: "var(--text)" }}>{pick.prospect.name}</span>
                            </div>
                            <div className="flex items-center gap-1 text-[11px] mt-0.5" style={{ color: "var(--text3)" }}>
                              <CollegeLogo school={pick.prospect.school} size={12} />
                              {pick.prospect.school}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )
              )}
            </div>
            {/* Mobile action bar */}
            <div className="flex gap-2 px-3 py-2.5 border-t flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
              {!isDraftComplete && (
                <button onClick={autoPick}
                  className="flex-1 py-2 rounded text-[11px] font-bold uppercase tracking-wider"
                  style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.25)", color: "var(--accent)", letterSpacing: "0.06em" }}>
                  Auto
                </button>
              )}
              {!isDraftComplete && !isUserTurn && (
                <button onClick={skipToMyPick}
                  className="flex-1 py-2 rounded text-[11px] font-bold uppercase tracking-wider"
                  style={{ background: "rgba(127,255,0,0.08)", border: "1px solid rgba(127,255,0,0.2)", color: "var(--accent3)", letterSpacing: "0.06em" }}>
                  Skip
                </button>
              )}
              {!isDraftComplete && (
                <button onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}
                  className="flex flex-1 items-center justify-center py-2 rounded text-[11px] font-bold uppercase tracking-wider"
                  style={{ background: paused ? "rgba(0,229,255,0.12)" : "var(--tint)", border: `1px solid ${paused ? "rgba(0,229,255,0.35)" : "var(--tint)"}`, color: paused ? "var(--accent)" : "var(--text3)", letterSpacing: "0.06em" }}>
                  {paused ? <PlayIcon /> : <PauseIcon />}
                </button>
              )}
              <button onClick={() => setTradeOpen(true)}
                className="flex-1 py-2 rounded text-[11px] font-bold uppercase tracking-wider"
                style={{ background: "rgba(255,215,0,0.07)", border: "1px solid rgba(255,215,0,0.2)", color: "var(--gold)", letterSpacing: "0.06em" }}>
                Trade
              </button>
              <button onClick={resetDraft}
                className="py-2 px-3 rounded text-[11px] font-bold uppercase tracking-wider"
                style={{ background: "rgba(255,61,87,0.07)", border: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)", letterSpacing: "0.06em" }}>
                <RestartIcon />
              </button>
            </div>
          </div>
        ) : (
          /* Make Pick tab */
          <div className="flex flex-col flex-1 overflow-hidden" style={{ background: "var(--bg2)" }}>
            {/* Position filter */}
            <div className="border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
              <div className="flex items-center">
                {([
                  { key: "all", label: "All" },
                  { key: "off", label: "Off" },
                  { key: "def", label: "Def" },
                  { key: "spec", label: "Spec" },
                ] as { key: "all"|"off"|"def"|"spec"; label: string }[]).map(({ key, label }) => (
                  <button key={key} onClick={() => { setPosFilter(key); setPosSubFilter(null); }}
                    className="px-3 py-3 text-xs font-bold uppercase tracking-wider transition"
                    style={{
                      color: posFilter === key && !posSubFilter ? "var(--accent)" : "var(--text3)",
                      borderBottom: posFilter === key && !posSubFilter ? "2px solid var(--accent)" : "2px solid transparent",
                      background: "transparent", letterSpacing: "0.1em",
                    }}>
                    {label}
                  </button>
                ))}
                <div className="flex-1" />
                <span className="pr-3 text-[11px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                  {filteredAvailable.length} left
                </span>
              </div>
              {posFilter !== "all" && (
                <div className="flex flex-wrap gap-1.5 px-3 pb-2 pt-1">
                  {(posFilter === "off" ? OFFENSE_POS : posFilter === "def" ? DEFENSE_POS : SPEC_POS).map((pos) => {
                    const active = posSubFilter === pos;
                    const cssPos = pos === "DL" ? "idl" : pos.toLowerCase();
                    return (
                      <button key={pos} onClick={() => setPosSubFilter(active ? null : pos)}
                        className="px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider transition"
                        style={{
                          background: active ? `var(--pos-${cssPos}, var(--accent))` : "var(--bg)",
                          border: `1px solid ${active ? `var(--pos-${cssPos}, var(--accent))` : "var(--border)"}`,
                          color: active ? "#050810" : "var(--text3)", letterSpacing: "0.08em",
                        }}>
                        {pos}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {/* Search */}
            <div className="px-3 py-2 border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
              <input type="text" placeholder="Search name, position, school…"
                value={searchQ} onChange={(e) => setSearchQ(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-xs"
                style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)" }} />
            </div>
            {/* Prospect list */}
            <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
              {filteredAvailable.slice(0, 100).map((p, i) => (
                <div key={p.id}
                  onClick={() => setPreviewProspect(p)}
                  className="flex items-center gap-3 px-3 py-3 border-b transition cursor-pointer"
                  style={{ borderColor: "var(--border)" }}
                  onTouchStart={(e) => { (e.currentTarget as HTMLDivElement).style.background = "rgba(0,229,255,0.04)"; }}
                  onTouchEnd={(e) => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}>
                  <span className="w-6 text-[11px] font-bold text-right flex-shrink-0"
                    style={{ color: i < 3 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                    {p.overall_rank}.
                  </span>
                  <PositionBadge position={p.position} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ color: "var(--text)" }}>{p.name}</div>
                    <div className="text-[11px]" style={{ color: "var(--text3)" }}>{p.school}</div>
                  </div>
                  <span className="text-[11px] font-bold flex-shrink-0"
                    style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                    {p.composite_grade}
                  </span>
                  {isUserTurn && (
                    <button
                      onClick={(e) => { e.stopPropagation(); makePickForSlot(currentPickIdx, p); setMobileDraftTab("board"); }}
                      className="flex-shrink-0 px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider"
                      style={{
                        background: "rgba(127,255,0,0.15)",
                        border: "1px solid rgba(127,255,0,0.4)",
                        color: "var(--accent3)",
                        letterSpacing: "0.06em",
                        fontFamily: "var(--font-orbitron, monospace)",
                      }}>
                      Draft
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Three-panel body */}
      <div className="hidden md:flex flex-1 overflow-hidden">

        {/* ── LEFT: Draft Board / My Picks ── */}
        <div className="flex flex-col border-r" style={{ width: 340, borderColor: "var(--border)", background: "var(--bg2)", flexShrink: 0 }}>
          {/* Tab bar */}
          <div className="flex border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
            {(["board","mypicks"] as const).map((tab) => (
              <button key={tab} onClick={() => setBoardTab(tab)}
                className="flex-1 py-3 text-xs font-bold uppercase tracking-wider transition"
                style={{
                  color: boardTab === tab ? "var(--accent)" : "var(--text3)",
                  borderBottom: boardTab === tab ? "2px solid var(--accent)" : "2px solid transparent",
                  background: "transparent",
                  letterSpacing: "0.1em",
                  fontFamily: "var(--font-barlow, sans-serif)",
                }}>
                {tab === "board" ? "Draft Board" : "My Picks"}
              </button>
            ))}
          </div>

          <div ref={leftPanelRef} className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
            {boardTab === "board" ? (
              // All picks grouped by round
              Array.from({ length: rounds }, (_, r) => r + 1).map((round) => {
                const roundPicks = picks.filter((p) => p.round === round);
                return (
                  <div key={round}>
                    <div className="px-4 py-2 text-[11px] uppercase tracking-widest font-bold flex items-center gap-2"
                      style={{ color: "var(--text3)", background: "var(--bg)", borderBottom: "1px solid var(--border)", letterSpacing: "0.12em" }}>
                      <div className="w-1 h-3 rounded-full" style={{ background: "var(--accent3)" }} />
                      Round {round}
                    </div>
                    {roundPicks.map((pick) => {
                      const idx = picks.indexOf(pick);
                      const isCurrent = idx === currentPickIdx && !isDraftComplete;
                      const isUser = userTeams.includes(pick.teamAbbr);
                      return (
                        <div key={pick.pick}
                          ref={isCurrent ? currentPickRowRef : undefined}
                          className="flex items-center gap-3 px-4 py-2.5 border-b transition"
                          style={{
                            borderColor: "var(--border)",
                            background: isCurrent
                              ? isUserTurn ? "rgba(127,255,0,0.06)" : "var(--tint)"
                              : "transparent",
                            borderLeft: isCurrent
                              ? `2px solid ${isUserTurn ? "var(--accent3)" : "var(--border2)"}`
                              : "2px solid transparent",
                          }}>
                          <span className="w-6 text-[11px] font-bold text-center flex-shrink-0"
                            style={{ color: round === 1 && pick.pick <= 10 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                            {pick.pick}
                          </span>
                          <div className="w-6 h-6 flex-shrink-0 flex items-center justify-center">
                            <TeamLogo abbr={pick.teamAbbr} size={22} />
                          </div>
                          <div className="flex-1 min-w-0">
                            {pick.prospect ? (
                              <div className="flex items-center gap-1.5">
                                <PositionBadge position={pick.prospect.position} size="sm" />
                                <span className="text-xs font-semibold truncate" style={{ color: isUser ? "var(--accent)" : "var(--text)" }}>
                                  {pick.prospect.name}
                                </span>
                              </div>
                            ) : isCurrent && isUserTurn ? (
                              <span className="text-xs italic" style={{ color: "var(--accent3)" }}>Your pick…</span>
                            ) : isCurrent ? (
                              <span className="text-xs italic" style={{ color: "var(--text3)" }}>Simulating…</span>
                            ) : (
                              <span className="text-xs truncate" style={{ color: "var(--text3)" }}>{TEAM_NAMES[pick.teamAbbr]}</span>
                            )}
                          </div>
                          {pick.via && !pick.prospect && (
                            <span className="text-[11px] font-bold flex-shrink-0 px-1.5 py-0.5 rounded"
                              style={{
                                color: pick.via === "COMP" ? "var(--gold)" : "var(--text3)",
                                background: pick.via === "COMP" ? "rgba(255,215,0,0.08)" : "var(--tint)",
                                border: `1px solid ${pick.via === "COMP" ? "rgba(255,215,0,0.2)" : "var(--border)"}`,
                                fontFamily: "var(--font-space-mono, monospace)",
                              }}>
                              {pick.via === "COMP" ? "COMP" : `via ${pick.via}`}
                            </span>
                          )}
                          {isUser && !pick.prospect && (
                            <div className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                              style={{ background: isCurrent ? "var(--accent3)" : "var(--accent)", opacity: 0.7 }} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })
            ) : (
              // My picks only
              myPicks.length === 0 ? (
                <div className="flex items-center justify-center h-32">
                  <span className="text-xs italic" style={{ color: "var(--text3)" }}>No picks yet</span>
                </div>
              ) : (
                myPicks.map((pick) => (
                  <div key={pick.pick} className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
                    <span className="text-[11px] font-bold w-8 text-center flex-shrink-0"
                      style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                      R{pick.round}.{pick.pick}
                    </span>
                    <TeamLogo abbr={pick.teamAbbr} size={22} />
                    <div className="flex-1 min-w-0">
                      {pick.prospect && (
                        <>
                          <div className="flex items-center gap-1.5">
                            <PositionBadge position={pick.prospect.position} size="sm" />
                            <span className="text-xs font-semibold truncate" style={{ color: "var(--text)" }}>{pick.prospect.name}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] mt-0.5" style={{ color: "var(--text3)" }}>
                            <CollegeLogo school={pick.prospect.school} size={12} />
                            {pick.prospect.school}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* ── MIDDLE: Command Center ── */}
        <div className="flex flex-col items-center justify-center gap-5 flex-shrink-0 px-8"
          style={{ width: 220, background: "var(--bg)" }}>

          {/* On the clock card */}
          <div className="w-full rounded-xl p-4 text-center" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
            <div className="text-[11px] uppercase tracking-widest mb-2" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>
              {isDraftComplete ? "Status" : "On the Clock"}
            </div>
            {isDraftComplete ? (
              <div className="flex flex-col items-center gap-2">
                <div className="text-sm font-bold" style={{ color: "var(--accent3)" }}>Draft Complete</div>
                <button onClick={() => setShowResults(true)}
                  className="px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition"
                  style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.3)", color: "var(--accent)", letterSpacing: "0.08em" }}>
                  View Results
                </button>
              </div>
            ) : currentPick ? (
              <>
                <div className="flex justify-center mb-2">
                  <TeamLogo abbr={currentPick.teamAbbr} size={40} />
                </div>
                <div className="text-xs font-bold mb-0.5" style={{ color: "var(--text)", fontFamily: "var(--font-orbitron, monospace)", fontSize: "11px" }}>
                  {currentPick.teamAbbr}
                </div>
                <div className="text-[11px]" style={{ color: "var(--text3)" }}>
                  Rd {currentPick.round} · Pick {currentPick.pick}
                </div>
                {isUserTurn && (
                  <div className="mt-2 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded"
                    style={{ background: "rgba(127,255,0,0.1)", color: "var(--accent3)", border: "1px solid rgba(127,255,0,0.25)" }}>
                    Your Pick
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Action buttons */}
          <div className="w-full space-y-2.5">
            {/* Auto Pick */}
            {!isDraftComplete && (
              <button
                onClick={autoPick}
                className="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition hover:opacity-80 flex items-center justify-center gap-2"
                style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.25)", color: "var(--accent)", letterSpacing: "0.08em" }}>
                <BoltIcon size={14} />
                Auto Pick
              </button>
            )}

            {/* Skip to my pick */}
            {!isDraftComplete && !isUserTurn && (
              <button
                onClick={skipToMyPick}
                className="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition hover:opacity-80 flex items-center justify-center gap-2"
                style={{ background: "rgba(127,255,0,0.08)", border: "1px solid rgba(127,255,0,0.2)", color: "var(--accent3)", letterSpacing: "0.08em" }}>
                <SkipIcon size={14} />
                Skip to Mine
              </button>
            )}

            {/* Pause / Resume */}
            {!isDraftComplete && (
              <button
                onClick={() => setPaused((p) => !p)}
                className="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition hover:opacity-80 flex items-center justify-center gap-2"
                style={{
                  background: paused ? "rgba(0,229,255,0.12)" : "var(--tint)",
                  border: `1px solid ${paused ? "rgba(0,229,255,0.35)" : "var(--tint)"}`,
                  color: paused ? "var(--accent)" : "var(--text3)",
                  letterSpacing: "0.08em",
                }}>
                {paused ? <PlayIcon /> : <PauseIcon />}
                {paused ? "Resume" : "Pause"}
              </button>
            )}

            {/* Propose Trade */}
            <button
              onClick={() => setTradeOpen(true)}
              className="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition hover:opacity-80 flex items-center justify-center gap-2"
              style={{ background: "rgba(255,215,0,0.07)", border: "1px solid rgba(255,215,0,0.2)", color: "var(--gold)", letterSpacing: "0.08em" }}>
              <SwapIcon size={14} />
              Propose Trade
            </button>

            {/* Back to setup */}
            <button
              onClick={resetDraft}
              className="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition hover:opacity-80 flex items-center justify-center gap-2"
              style={{ background: "rgba(255,61,87,0.07)", border: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)", letterSpacing: "0.08em" }}>
              <RestartIcon size={14} />
              Restart
            </button>
          </div>
        </div>

        {/* ── RIGHT: Available Prospects ── */}
        <div className="flex flex-col flex-1 border-l" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
          {/* Position filter tabs */}
          <div className="border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
            {/* Side of ball row */}
            <div className="flex items-center">
              {([
                { key: "all",  label: "All" },
                { key: "off",  label: "Offense" },
                { key: "def",  label: "Defense" },
                { key: "spec", label: "Special" },
              ] as { key: "all"|"off"|"def"|"spec"; label: string }[]).map(({ key, label }) => (
                <button key={key}
                  onClick={() => { setPosFilter(key); setPosSubFilter(null); }}
                  className="px-4 py-3 text-xs font-bold uppercase tracking-wider transition"
                  style={{
                    color: posFilter === key && !posSubFilter ? "var(--accent)" : "var(--text3)",
                    borderBottom: posFilter === key && !posSubFilter ? "2px solid var(--accent)" : "2px solid transparent",
                    background: "transparent",
                    letterSpacing: "0.1em",
                  }}>
                  {label}
                </button>
              ))}
              <div className="flex-1" />
              <span className="pr-4 text-[11px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                {filteredAvailable.length} left
              </span>
            </div>

            {/* Position sub-filter pills — shown for off / def / spec */}
            {posFilter !== "all" && (
              <div className="flex flex-wrap gap-1.5 px-4 pb-2.5 pt-1">
                {(posFilter === "off" ? OFFENSE_POS : posFilter === "def" ? DEFENSE_POS : SPEC_POS).map((pos) => {
                  const active = posSubFilter === pos;
                  const cssPos = pos === "DL" ? "idl" : pos.toLowerCase();
                  const label = pos === "K" ? "Kicker" : pos === "P" ? "Punter" : pos;
                  return (
                    <button key={pos}
                      onClick={() => setPosSubFilter(active ? null : pos)}
                      className="px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider transition"
                      style={{
                        background: active ? `var(--pos-${cssPos}, var(--accent))` : "var(--bg)",
                        border: `1px solid ${active ? `var(--pos-${cssPos}, var(--accent))` : "var(--border)"}`,
                        color: active ? "#050810" : "var(--text3)",
                        letterSpacing: "0.08em",
                      }}>
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Search */}
          <div className="px-4 py-2.5 border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
            <input
              type="text"
              placeholder="Search name, position, school…"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-xs"
              style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)" }}
            />
          </div>

          {/* Prospect list */}
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
            {filteredAvailable.slice(0, 100).map((p, i) => (
              <div key={p.id}
                onClick={() => setPreviewProspect(p)}
                className="flex items-center gap-3 px-4 py-3 border-b transition cursor-pointer"
                style={{ borderColor: "var(--border)" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = "rgba(0,229,255,0.04)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}>
                <span className="w-6 text-[11px] font-bold text-right flex-shrink-0"
                  style={{ color: i < 3 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                  {p.overall_rank}.
                </span>
                {/* Headshot */}
                <div className="flex-shrink-0 rounded overflow-hidden"
                  style={{ width: 32, height: 32, background: "var(--bg2)", border: "1px solid var(--border)" }}>
                  {headshotMap[p.id] ? (
                    <img src={headshotMap[p.id]} alt={p.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[11px] font-bold opacity-30"
                      style={{ color: "var(--text)", fontFamily: "var(--font-orbitron, monospace)" }}>
                      {p.name[0]}
                    </div>
                  )}
                </div>
                <PositionBadge position={p.position} size="sm" />
                <div className="flex-1 min-w-0">
                  <button className="block max-w-full text-left text-sm font-semibold truncate" style={{ color: "var(--text)" }}>
                    {p.name}
                  </button>
                  <div className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text3)" }}>
                    <CollegeLogo school={p.school} size={12} />
                    {p.position} · {p.school}
                  </div>
                </div>
                <span className="text-[11px] font-bold flex-shrink-0 mr-2"
                  style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                  {p.composite_grade}
                </span>
                {isUserTurn && (
                  <button
                    onClick={(e) => { e.stopPropagation(); makePickForSlot(currentPickIdx, p); }}
                    className="flex-shrink-0 px-3 py-1 rounded text-[11px] font-bold uppercase tracking-wider transition"
                    style={{
                      background: "rgba(127,255,0,0.12)",
                      border: "1px solid rgba(127,255,0,0.35)",
                      color: "var(--accent3)",
                      letterSpacing: "0.08em",
                      fontFamily: "var(--font-orbitron, monospace)",
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(127,255,0,0.22)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(127,255,0,0.12)"; }}>
                    Draft
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Trade Modal */}
      {tradeOpen && (
        <TradeModal
          picks={picks}
          allPicks={tradeInventory}
          futures={futures}
          userTeams={userTeams}
          defaultCpuTeam={
            // Default to current on-clock team if it's a CPU team
            currentPick && !userTeams.includes(currentPick.teamAbbr) ? currentPick.teamAbbr : null
          }
          onClose={() => setTradeOpen(false)}
          onAccept={handleTradeAccept}
        />
      )}

      {/* Prospect profile modal */}
      {previewProspect && (() => {
        const pct = getPercentilesByProspect(previewProspect);
        const radarData = pct.map((m) => ({ label: m.metric_name, value: m.percentile_value }));
        const { color: posColor } = getPositionColor(previewProspect.position);
        const measurables = [
          { label: "Height",     value: formatHeight(previewProspect.height_in) },
          { label: "Weight",     value: previewProspect.weight_lbs ? `${previewProspect.weight_lbs} lbs` : "—" },
          { label: "40-yd Dash", value: previewProspect.forty_time ? `${formatForty(previewProspect.forty_time)}s` : "—" },
          { label: "Vertical",   value: previewProspect.vertical_in ? `${previewProspect.vertical_in}"` : "—" },
          { label: "Broad Jump", value: formatBroadJump(previewProspect.broad_jump_in) },
          { label: "3-Cone",     value: previewProspect.three_cone ? `${previewProspect.three_cone}s` : "—" },
          { label: "Hand Size",  value: formatMeasurement(previewProspect.hand_size_raw) },
          { label: "Arm Length", value: formatMeasurement(previewProspect.arm_length_raw) },
          { label: "Wingspan",   value: formatMeasurement(previewProspect.wingspan_raw) },
          { label: "RAS Score",  value: formatRAS(previewProspect.ras_score) },
        ];
        return (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              style={{ background: "rgba(5,8,16,0.75)" }}
              onClick={() => setPreviewProspect(null)}
            />
            {/* Centered modal */}
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-6"
              style={{ pointerEvents: "none" }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label={previewProspect.name}
                className="flex flex-col rounded-2xl overflow-hidden"
                style={{
                  width: "min(900px, 95vw)",
                  maxHeight: "90vh",
                  background: "var(--bg)",
                  border: `1px solid ${alpha(posColor, 19)}`,
                  boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
                  pointerEvents: "all",
                }}
              >
                {/* Header */}
                <div
                  className="px-8 py-5 border-b flex-shrink-0"
                  style={{
                    borderColor: "var(--border)",
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      {/* Headshot */}
                      {headshotMap[previewProspect.id] && (
                        <div
                          className="flex-shrink-0 rounded-xl overflow-hidden"
                          style={{
                            width: 96,
                            height: 96,
                            background: "var(--bg2)",
                            border: `2px solid ${alpha(posColor, 19)}`,
                          }}
                        >
                          <img
                            src={headshotMap[previewProspect.id]}
                            alt={previewProspect.name}
                            width={96}
                            height={96}
                            style={{ objectFit: "cover", objectPosition: "top center", width: "100%", height: "100%" }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <PositionBadge position={previewProspect.position} size="lg" />
                          {previewProspect.round_projection && (
                            <span className="text-xs px-2 py-1 rounded" style={{ background: "rgba(127,255,0,0.1)", border: "1px solid rgba(127,255,0,0.2)", color: "var(--accent3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                              {previewProspect.round_projection} Projection
                            </span>
                          )}
                        </div>
                        <h2 className="text-3xl font-black" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)", letterSpacing: "-0.02em" }}>
                          {previewProspect.name}
                        </h2>
                        <div className="flex items-center gap-1.5 text-sm mt-0.5" style={{ color: "var(--text2)" }}>
                          <CollegeLogo school={previewProspect.school} size={16} />
                          {previewProspect.school}{previewProspect.conference ? ` · ${previewProspect.conference}` : ""}{previewProspect.class_year ? ` · ${previewProspect.class_year}` : ""}
                        </div>
                      </div>
                    </div>

                    {/* Stat badges */}
                    <div className="flex flex-wrap gap-3 items-start">
                      {[
                        { label: "Overall Rank", value: `#${previewProspect.overall_rank}`, color: "var(--accent)" },
                        { label: "Pos Rank",     value: `#${previewProspect.positional_rank || "—"}`, color: "var(--gold)" },
                        { label: "Composite",    value: String(previewProspect.composite_grade), color: getGradeColor(previewProspect.composite_grade) },
                        { label: "RAS",          value: formatRAS(previewProspect.ras_score), color: "var(--accent3)" },
                      ].map(({ label, value, color }) => (
                        <div key={label} className="text-center px-4 py-3 rounded-lg" style={{ background: alpha(color, 3), border: `1px solid ${alpha(color, 15)}`, minWidth: 72 }}>
                          <div className="text-xl font-bold" style={{ color, fontFamily: "var(--font-orbitron, monospace)" }}>{value}</div>
                          <div className="text-[11px] uppercase tracking-widest mt-0.5" style={{ color: "var(--text3)" }}>{label}</div>
                        </div>
                      ))}
                      <button
                        onClick={() => setPreviewProspect(null)}
                        aria-label="Close"
                        className="w-10 h-10 rounded-lg flex flex-shrink-0 items-center justify-center ml-2"
                        style={{ color: "var(--text3)", background: "var(--panel)", border: "1px solid var(--border)" }}>
                        <CloseIcon size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Measurables bar */}
                  <div className="flex flex-wrap gap-x-6 gap-y-3 mt-4 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
                    {measurables.slice(0, 6).map(({ label, value }) => (
                      <div key={label}>
                        <div className="text-[11px] uppercase tracking-widest mb-0.5" style={{ color: "var(--text3)" }}>{label}</div>
                        <div className="text-sm font-semibold" style={{ color: "var(--text2)", fontFamily: "var(--font-space-mono, monospace)" }}>{value}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Body: two-column */}
                <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
                  <div className="grid grid-cols-2 gap-6 p-8">
                    {/* Left: radar + percentiles */}
                    <div className="space-y-5">
                      <div className="rounded-xl p-5" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
                        <div className="text-[11px] uppercase tracking-widest mb-3" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>Athletic Profile</div>
                        <div className="flex justify-center">
                          <RadarChart metrics={radarData} size={240} color={posColor} />
                        </div>
                      </div>
                      {pct.length > 0 && (
                        <div className="rounded-xl p-5 space-y-3" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
                          <div className="text-[11px] uppercase tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>Percentile Rankings</div>
                          {pct.map((p) => (
                            <PercentileBar key={p.metric_name} label={p.metric_name} value={p.percentile_value} />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right: grades + comp + summary */}
                    <div className="space-y-5">
                      {/* Grade breakdown */}
                      <div className="rounded-xl p-5" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
                        <div className="text-[11px] uppercase tracking-widest mb-4" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>Grade Breakdown</div>
                        <div className="space-y-4">
                          {[
                            { label: "Composite Grade", value: previewProspect.composite_grade },
                            { label: "Floor Grade",     value: previewProspect.floor_grade || 0 },
                          ].map(({ label, value }) => (
                            <div key={label}>
                              <div className="text-xs mb-1.5" style={{ color: "var(--text2)" }}>{label}</div>
                              <GradeBar grade={value} height={6} />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Player comp */}
                      <div className="rounded-xl p-5" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
                        <div className="text-[11px] uppercase tracking-widest mb-2" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>Player Comparison</div>
                        <div className="text-xl font-bold" style={{ color: previewProspect.player_comp ? "var(--gold)" : "var(--text3)", fontStyle: previewProspect.player_comp ? "normal" : "italic", fontFamily: "var(--font-barlow, sans-serif)" }}>
                          {previewProspect.player_comp || "No comp yet"}
                        </div>
                        {previewProspect.player_comp && (
                          <div className="text-xs mt-1" style={{ color: "var(--text3)" }}>Historical comp based on athletic profile and production</div>
                        )}
                      </div>

                      {/* Summary */}
                      {report?.summary && (
                        <div className="rounded-xl p-5" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
                          <div className="text-[11px] uppercase tracking-widest mb-3" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>Executive Summary</div>
                          <p className="text-sm leading-relaxed" style={{ color: "var(--text2)", lineHeight: "1.7" }}>{report.summary}</p>
                        </div>
                      )}

                      {/* Team fits */}
                      {previewProspect.team_fits && previewProspect.team_fits.length > 0 && (
                        <div className="rounded-xl p-5" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
                          <div className="text-[11px] uppercase tracking-widest mb-3" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>Team Fits</div>
                          <div className="flex flex-wrap gap-2">
                            {previewProspect.team_fits.map((abbr) => (
                              <div key={abbr} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
                                <TeamLogo abbr={abbr} size={18} />
                                <span className="text-[11px] font-bold" style={{ color: "var(--text2)", fontFamily: "var(--font-orbitron, monospace)" }}>{abbr}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer: draft button */}
                {isUserTurn && (
                  <div className="px-8 py-4 border-t flex-shrink-0 flex items-center justify-between gap-4" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
                    <span className="text-xs" style={{ color: "var(--text3)" }}>
                      Pick {currentPick?.pick} · {currentPick?.teamAbbr}
                    </span>
                    <button
                      onClick={() => { makePickForSlot(currentPickIdx, previewProspect); setPreviewProspect(null); }}
                      className="px-8 py-3 rounded-xl font-black uppercase tracking-widest transition"
                      style={{
                        background: "var(--accent3)",
                        border: "1px solid var(--accent3)",
                        color: "#050810",
                        fontFamily: "var(--font-orbitron, monospace)",
                        fontSize: "12px",
                        letterSpacing: "0.12em",
                      }}>
                      Draft {previewProspect.name.split(" ").pop()}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        );
      })()}
    </div>
  );
}
