"use client";

import { useState, useEffect, useRef } from "react";
import { HISTORICAL_BOARDS, HistoricalProspect } from "@/lib/redraft-boards";
import { teamNeedsByYear, draftOrderByYear } from "@/lib/historical-data";
import { getCollegeLogo } from "@/lib/college-logos";

/* eslint-disable @next/next/no-img-element */

const TEAM_NAMES: Record<string, string> = {
  ARI: "Arizona Cardinals",   ATL: "Atlanta Falcons",
  BAL: "Baltimore Ravens",    BUF: "Buffalo Bills",
  CAR: "Carolina Panthers",   CHI: "Chicago Bears",
  CIN: "Cincinnati Bengals",  CLE: "Cleveland Browns",
  DAL: "Dallas Cowboys",      DEN: "Denver Broncos",
  DET: "Detroit Lions",       GB:  "Green Bay Packers",
  HOU: "Houston Texans",      IND: "Indianapolis Colts",
  JAX: "Jacksonville Jaguars",KC:  "Kansas City Chiefs",
  LAC: "Los Angeles Chargers",LAR: "Los Angeles Rams",
  LV:  "Las Vegas Raiders",   MIA: "Miami Dolphins",
  MIN: "Minnesota Vikings",   NE:  "New England Patriots",
  NO:  "New Orleans Saints",  NYG: "New York Giants",
  NYJ: "New York Jets",       PHI: "Philadelphia Eagles",
  PIT: "Pittsburgh Steelers", SEA: "Seattle Seahawks",
  SF:  "San Francisco 49ers", TB:  "Tampa Bay Buccaneers",
  TEN: "Tennessee Titans",    WSH: "Washington Commanders",
};

const AFC_DIVS = [
  { div: "AFC East",  teams: ["BUF","MIA","NE","NYJ"] },
  { div: "AFC North", teams: ["BAL","CIN","CLE","PIT"] },
  { div: "AFC South", teams: ["HOU","IND","JAX","TEN"] },
  { div: "AFC West",  teams: ["DEN","KC","LAC","LV"] },
];
const NFC_DIVS = [
  { div: "NFC East",  teams: ["DAL","NYG","PHI","WSH"] },
  { div: "NFC North", teams: ["CHI","DET","GB","MIN"] },
  { div: "NFC South", teams: ["ATL","CAR","NO","TB"] },
  { div: "NFC West",  teams: ["ARI","LAR","SEA","SF"] },
];

const POS_COLORS: Record<string, string> = {
  QB: "#e05050", RB: "#3ab2b2", WR: "#7fff00", TE: "#ff8c00",
  OT: "#5080e0", IOL: "#6080e0", EDGE: "#e0b830", DL: "#e07830",
  LB: "#c050d0", CB: "#50d0c0", S: "#30b0e0", K: "#909090", P: "#a0a0a0",
};

function TeamLogo({ abbr, size = 36 }: { abbr: string; size?: number }) {
  return (
    <img
      src={`https://a.espncdn.com/i/teamlogos/nfl/500/${abbr.toLowerCase()}.png`}
      alt={abbr}
      width={size}
      height={size}
      style={{ objectFit: "contain" }}
      onError={(e) => { (e.target as HTMLImageElement).style.opacity = "0.3"; }}
    />
  );
}

function PosBadge({ pos }: { pos: string }) {
  const color = POS_COLORS[pos] || "#808080";
  return (
    <span
      className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded flex-shrink-0"
      style={{
        background: `${color}22`,
        border: `1px solid ${color}55`,
        color,
        fontFamily: "var(--font-barlow, sans-serif)",
        letterSpacing: "0.06em",
      }}
    >
      {pos}
    </span>
  );
}

interface DraftSlot {
  pick: number;
  round: number;
  teamAbbr: string;
  prospect: HistoricalProspect | null;
}

function buildDraftSlots(year: number): DraftSlot[] {
  const order = draftOrderByYear[year];
  if (!order) return [];
  const picks = Object.keys(order).map(Number).sort((a, b) => a - b);
  // Approximate rounds: ~32 picks per round (close enough for display)
  return picks.map((pickNum) => ({
    pick: pickNum,
    round: Math.min(7, Math.ceil(pickNum / 32)),
    teamAbbr: order[pickNum],
    prospect: null,
  }));
}

function simulateCpuPick(
  teamAbbr: string,
  available: HistoricalProspect[],
  year: number,
  needsWeight: number,  // 0–100
  randomness: number    // 0–100
): HistoricalProspect | null {
  if (available.length === 0) return null;
  const needs: string[] = (teamNeedsByYear[year] as Record<string, string[]>)?.[teamAbbr] || [];
  const needsFactor = needsWeight / 100;
  const randFactor  = randomness / 100;
  // Pool size scales with randomness: at 0 → top 3, at 100 → top 30
  const poolSize = Math.max(1, Math.round(3 + randFactor * 27));
  const pool = available.slice(0, Math.min(poolSize, available.length));
  const scored = pool.map((p) => {
    const idx = needs.indexOf(p.position);
    let score = 1000 / p.rank;
    if (idx === 0)        score += needsFactor * 4.0;
    else if (idx === 1)   score += needsFactor * 3.0;
    else if (idx === 2)   score += needsFactor * 2.5;
    else if (idx === 3)   score += needsFactor * 2.0;
    else if (idx <= 6)    score += needsFactor * 1.0;
    else if (idx >= 7)    score += needsFactor * 0.5;
    score += (Math.random() - 0.3) * randFactor * 0.5;
    return { p, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].p;
}

function SliderInput({
  label, leftLabel, rightLabel, value, onChange, color = "var(--accent)",
}: {
  label: string; leftLabel: string; rightLabel: string;
  value: number; onChange: (v: number) => void; color?: string;
}) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text2)", letterSpacing: "0.1em" }}>{label}</span>
        <span className="text-[10px] font-bold" style={{ color, fontFamily: "var(--font-space-mono, monospace)" }}>{value}</span>
      </div>
      <input
        type="range" min={0} max={100} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
        style={{
          background: `linear-gradient(to right, ${color} 0%, ${color} ${value}%, var(--border2) ${value}%, var(--border2) 100%)`,
          outline: "none",
        }}
      />
      <div className="flex justify-between mt-1">
        <span className="text-[9px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>{leftLabel}</span>
        <span className="text-[9px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>{rightLabel}</span>
      </div>
    </div>
  );
}

type Phase = "setup" | "draft";

export default function RedraftPage() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [year, setYear] = useState<number | null>(null);
  const [rounds, setRounds] = useState<number>(1);
  const [userTeam, setUserTeam] = useState<string | null>(null);
  const [allMode, setAllMode] = useState(false);
  const [speed, setSpeed] = useState<"slow" | "normal" | "fast" | "lightspeed">("normal");
  const [randomness, setRandomness] = useState(75);
  const [teamNeedsSlider, setTeamNeedsSlider] = useState(75);

  const canEnter = year !== null && (allMode || userTeam !== null);

  const [slots, setSlots] = useState<DraftSlot[]>([]);
  const [available, setAvailable] = useState<HistoricalProspect[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [posFilter, setPosFilter] = useState<"all" | "off" | "def" | "spec">("all");
  const [posSubFilter, setPosSubFilter] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [boardTab, setBoardTab] = useState<"board" | "mypicks">("board");
  const [showRecap, setShowRecap] = useState(false);
  const [mobileDraftTab, setMobileDraftTab] = useState<"board" | "pick">("board");

  const slotsRef = useRef<DraftSlot[]>([]);
  const availableRef = useRef<HistoricalProspect[]>([]);
  slotsRef.current = slots;
  availableRef.current = available;

  const OFFENSE_POS = ["QB", "RB", "WR", "TE", "OT", "IOL"];
  const DEFENSE_POS = ["EDGE", "DL", "LB", "CB", "S"];
  const SPEC_POS    = ["K", "P"];

  const currentSlotIdx = slots.findIndex((s) => s.prospect === null);
  const isDraftComplete = slots.length > 0 && currentSlotIdx === -1;
  const currentSlot = currentSlotIdx !== -1 ? slots[currentSlotIdx] : null;
  const isUserTurn = allMode ? currentSlot !== null : (userTeam !== null && currentSlot?.teamAbbr === userTeam);

  const filteredAvailable = available.filter((p) => {
    const q = searchQ.toLowerCase();
    const matchesSearch = !q ||
      p.name.toLowerCase().includes(q) ||
      p.position.toLowerCase().includes(q) ||
      p.college.toLowerCase().includes(q);
    const matchesPos =
      posSubFilter ? p.position === posSubFilter :
      posFilter === "all"  ? true :
      posFilter === "off"  ? OFFENSE_POS.includes(p.position) :
      posFilter === "def"  ? DEFENSE_POS.includes(p.position) :
      SPEC_POS.includes(p.position);
    return matchesSearch && matchesPos;
  });

  const myPicks = allMode
    ? slots.filter((s) => s.prospect !== null)
    : userTeam
      ? slots.filter((s) => s.teamAbbr === userTeam && s.prospect !== null)
      : [];

  const makePickForSlot = (slotIdx: number, prospect: HistoricalProspect) => {
    setSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = { ...next[slotIdx], prospect };
      return next;
    });
    setAvailable((prev) => prev.filter((p) => !(p.rank === prospect.rank && p.name === prospect.name)));
  };

  // Auto-show recap when draft finishes
  useEffect(() => {
    if (isDraftComplete) setShowRecap(true);
  }, [isDraftComplete]);

  // CPU auto-sim
  useEffect(() => {
    if (phase !== "draft" || isDraftComplete || isUserTurn || currentSlotIdx === -1 || paused) return;

    const delay = speed === "slow" ? 1200 : speed === "normal" ? 300 : speed === "fast" ? 50 : 8;
    const timer = setTimeout(() => {
      const avail = availableRef.current;
      const idx = slotsRef.current.findIndex((s) => s.prospect === null);
      if (idx === -1 || avail.length === 0) return;
      const slot = slotsRef.current[idx];
      const chosen = simulateCpuPick(slot.teamAbbr, avail, year, teamNeedsSlider, randomness);
      if (chosen) makePickForSlot(idx, chosen);
    }, delay);

    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlotIdx, phase, isDraftComplete, isUserTurn, speed, paused, year, teamNeedsSlider, randomness]);

  const enterDraft = () => {
    if (!year || !rounds) return;
    const allSlots = buildDraftSlots(year).filter((s) => s.round <= rounds);
    setSlots(allSlots);
    setAvailable([...(HISTORICAL_BOARDS[year] || [])]);
    setSearchQ("");
    setPosFilter("all");
    setPosSubFilter(null);
    setPaused(false);
    setBoardTab("board");
    setPhase("draft");
  };

  const resetDraft = () => {
    setPhase("setup");
    setSlots([]);
    setAvailable([]);
    setPaused(false);
    setShowRecap(false);
  };

  // ── SETUP SCREEN ────────────────────────────────────────────────────────────
  if (phase === "setup") {
    const allSlots = year ? buildDraftSlots(year) : [];
    const totalPicks = rounds ? allSlots.filter((s) => s.round <= rounds).length : allSlots.length;
    const totalProspects = year ? (HISTORICAL_BOARDS[year]?.length || 0) : 0;

    return (
      <div className="min-h-screen" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>
        {/* Header */}
        <div
          className="px-4 md:px-8 py-5 border-b"
          style={{ borderColor: "var(--border)", background: "linear-gradient(180deg, rgba(255,61,87,0.04) 0%, transparent 100%)" }}
        >
          <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: "var(--accent2)", letterSpacing: "0.15em" }}>
            Hindsight · Historical Simulator
          </div>
          <h1 className="text-3xl font-black" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>
            Redraft <span style={{ color: "var(--accent2)" }}>Simulator</span>
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text2)" }}>
            Replay any draft class (2016–2025) with hindsight. Pick your team — the CPU handles the rest.
          </p>
        </div>

        {/* ── YEAR PICKER — full width, prominent ── */}
        <div className="px-4 md:px-8 py-6 border-b" style={{ borderColor: "var(--border)", background: "rgba(255,61,87,0.02)" }}>
          <div className="flex items-center gap-4 mb-3">
            <div className="text-sm font-black uppercase tracking-widest" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)", letterSpacing: "0.12em" }}>
              Select Draft Class
            </div>
            {!year && (
              <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
                style={{ background: "rgba(255,61,87,0.12)", color: "var(--accent2)", border: "1px solid rgba(255,61,87,0.3)" }}>
                Required
              </span>
            )}
            {year && (
              <span className="text-xs font-bold" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                {totalProspects} prospects · {allSlots.length} total picks
              </span>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {[2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016].map((y) => (
              <button
                key={y}
                onClick={() => setYear(y)}
                className="px-5 py-2.5 rounded-lg text-base font-black transition-all"
                style={{
                  background: year === y ? "rgba(255,61,87,0.18)" : "var(--panel)",
                  border: `1px solid ${year === y ? "rgba(255,61,87,0.55)" : "var(--border)"}`,
                  color: year === y ? "var(--accent2)" : "var(--text2)",
                  fontFamily: "var(--font-space-mono, monospace)",
                  boxShadow: year === y ? "0 0 16px rgba(255,61,87,0.18)" : "none",
                }}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6 p-4 md:p-8">
          {/* Team grid */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-xs uppercase tracking-widest font-semibold mb-1" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>
                  Pick Your Team
                </div>
                <div className="text-[10px]" style={{ color: "var(--text3)" }}>
                  {allMode ? "All 32 teams — you pick for everyone" : userTeam ? `${userTeam} — ${TEAM_NAMES[userTeam]}` : "No team selected — CPU controls all picks"}
                </div>
              </div>
              <button
                onClick={() => { setAllMode((m) => !m); setUserTeam(null); }}
                className="flex items-center gap-2 px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider transition-all flex-shrink-0"
                style={{
                  background: allMode ? "rgba(255,61,87,0.15)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${allMode ? "rgba(255,61,87,0.4)" : "var(--border)"}`,
                  color: allMode ? "var(--accent2)" : "var(--text3)",
                  letterSpacing: "0.1em",
                }}
              >
                <span
                  className="w-8 h-4 rounded-full relative transition-all inline-block flex-shrink-0"
                  style={{ background: allMode ? "var(--accent2)" : "var(--border2)" }}
                >
                  <span
                    className="absolute top-0.5 w-3 h-3 rounded-full transition-all"
                    style={{ background: "#fff", left: allMode ? "calc(100% - 14px)" : "2px" }}
                  />
                </span>
                All 32
              </button>
            </div>

            <div className="grid grid-cols-2 gap-5">
              {/* AFC */}
              <div>
                <div
                  className="text-center text-xs font-black uppercase tracking-widest py-2 rounded-t mb-3"
                  style={{ background: "rgba(220,40,40,0.12)", border: "1px solid rgba(220,40,40,0.25)", color: "#e05050", fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.15em" }}
                >
                  AFC
                </div>
                <div className="space-y-4">
                  {AFC_DIVS.map(({ div, teams }) => (
                    <div key={div}>
                      <div className="text-[9px] uppercase tracking-widest mb-1.5 px-1" style={{ color: "var(--text3)" }}>{div}</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {teams.map((abbr) => {
                          const active = userTeam === abbr;
                          return (
                            <button
                              key={abbr}
                              onClick={() => setUserTeam(active ? null : abbr)}
                              title={TEAM_NAMES[abbr]}
                              className="flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-150"
                              style={{
                                background: active ? "rgba(255,61,87,0.12)" : "var(--panel)",
                                border: `2px solid ${active ? "rgba(255,61,87,0.5)" : "var(--border)"}`,
                                boxShadow: active ? "0 0 8px rgba(255,61,87,0.15)" : "none",
                                minHeight: 52,
                              }}
                            >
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
                <div
                  className="text-center text-xs font-black uppercase tracking-widest py-2 rounded-t mb-3"
                  style={{ background: "rgba(30,60,180,0.12)", border: "1px solid rgba(30,60,180,0.3)", color: "#6080e0", fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.15em" }}
                >
                  NFC
                </div>
                <div className="space-y-4">
                  {NFC_DIVS.map(({ div, teams }) => (
                    <div key={div}>
                      <div className="text-[9px] uppercase tracking-widest mb-1.5 px-1" style={{ color: "var(--text3)" }}>{div}</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {teams.map((abbr) => {
                          const active = userTeam === abbr;
                          return (
                            <button
                              key={abbr}
                              onClick={() => setUserTeam(active ? null : abbr)}
                              title={TEAM_NAMES[abbr]}
                              className="flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-150"
                              style={{
                                background: active ? "rgba(255,61,87,0.12)" : "var(--panel)",
                                border: `2px solid ${active ? "rgba(255,61,87,0.5)" : "var(--border)"}`,
                                boxShadow: active ? "0 0 8px rgba(255,61,87,0.15)" : "none",
                                minHeight: 52,
                              }}
                            >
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
            <div className="rounded-xl p-6 space-y-5 sticky top-6" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>

              {/* ── ROUNDS ── */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text2)", letterSpacing: "0.1em" }}>
                  Rounds
                </div>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((r) => (
                    <button
                      key={r}
                      onClick={() => setRounds(r)}
                      className="flex-1 h-9 rounded-lg text-sm font-bold transition-all"
                      style={{
                        background: rounds === r ? "var(--accent2)" : "var(--bg2)",
                        border: `1px solid ${rounds === r ? "var(--accent2)" : "var(--border)"}`,
                        color: rounds === r ? "#fff" : "var(--text2)",
                        fontFamily: "var(--font-space-mono, monospace)",
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ borderTop: "1px solid var(--border)" }} />

              {/* CPU speed */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text2)", letterSpacing: "0.1em" }}>
                  CPU Speed
                </div>
                <div className="flex gap-1.5">
                  {(["slow", "normal", "fast", "lightspeed"] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSpeed(s)}
                      className="flex-1 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all capitalize"
                      style={{
                        background: speed === s ? (s === "lightspeed" ? "rgba(255,215,0,0.12)" : "rgba(0,229,255,0.12)") : "var(--bg2)",
                        border: `1px solid ${speed === s ? (s === "lightspeed" ? "rgba(255,215,0,0.5)" : "rgba(0,229,255,0.4)") : "var(--border)"}`,
                        color: speed === s ? (s === "lightspeed" ? "var(--gold)" : "var(--accent)") : "var(--text3)",
                        letterSpacing: "0.06em",
                      }}
                    >
                      {s === "lightspeed" ? "Lightspeed" : s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sliders */}
              <SliderInput
                label="Randomness"
                leftLabel="Chaotic"
                rightLabel="Predictable"
                value={randomness}
                onChange={setRandomness}
                color="var(--accent2)"
              />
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
                  { label: "Class",     value: year ? String(year) : "—" },
                  { label: "Rounds",    value: String(rounds) },
                  { label: "Picks",     value: year ? String(totalPicks) : "—" },
                  { label: "Your Team", value: allMode ? "All 32" : userTeam || "CPU All" },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-center">
                    <span className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>{label}</span>
                    <span className="text-[11px] font-bold" style={{ color: "var(--text2)", fontFamily: "var(--font-space-mono, monospace)" }}>{value}</span>
                  </div>
                ))}
              </div>

              {/* Start button */}
              <button
                onClick={enterDraft}
                disabled={!canEnter}
                className="w-full py-3 rounded-xl font-black uppercase tracking-widest transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: canEnter ? "linear-gradient(135deg, var(--accent2), rgba(255,61,87,0.7))" : "var(--bg2)",
                  border: `1px solid ${canEnter ? "var(--accent2)" : "var(--border)"}`,
                  color: canEnter ? "#fff" : "var(--text3)",
                  fontFamily: "var(--font-orbitron, monospace)",
                  fontSize: "12px",
                  letterSpacing: "0.12em",
                  boxShadow: canEnter ? "0 0 24px rgba(255,61,87,0.2)" : "none",
                }}
              >
                {!year ? "Select a Year" : (!allMode && !userTeam) ? "Select a Team" : "Start Redraft"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── DRAFT SCREEN ─────────────────────────────────────────────────────────────
  const completedCount = slots.filter((s) => s.prospect !== null).length;
  const totalPicks = slots.length;

  return (
    <div
      style={{
        fontFamily: "var(--font-barlow, sans-serif)",
        height: "calc(100vh - 56px)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ── Slim progress header ── */}
      <div
        className="px-6 py-2.5 border-b flex items-center gap-4 flex-shrink-0"
        style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
      >
        <span
          className="text-[10px] uppercase tracking-widest font-bold flex-shrink-0"
          style={{ color: "var(--accent2)", fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.12em" }}
        >
          {year} Redraft
        </span>

        {/* On the clock */}
        {currentSlot && !isDraftComplete && (
          <div className="flex items-center gap-2 flex-shrink-0">
            <TeamLogo abbr={currentSlot.teamAbbr} size={22} />
            <span
              className="text-[10px] font-bold"
              style={{ color: isUserTurn ? "var(--accent2)" : "var(--text2)", fontFamily: "var(--font-orbitron, monospace)" }}
            >
              {currentSlot.teamAbbr}
            </span>
            <span className="text-[9px]" style={{ color: "var(--text3)" }}>
              · Pick {currentSlot.pick}
            </span>
            {isUserTurn && (
              <span
                className="text-[9px] font-bold px-2 py-0.5 rounded"
                style={{ background: "rgba(255,61,87,0.12)", color: "var(--accent2)", border: "1px solid rgba(255,61,87,0.3)" }}
              >
                YOUR PICK
              </span>
            )}
          </div>
        )}
        {isDraftComplete && (
          <button
            onClick={() => setShowRecap((v) => !v)}
            className="px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all flex-shrink-0"
            style={{
              background: showRecap ? "rgba(127,255,0,0.12)" : "rgba(127,255,0,0.07)",
              border: `1px solid ${showRecap ? "rgba(127,255,0,0.4)" : "rgba(127,255,0,0.2)"}`,
              color: "var(--accent3)",
              letterSpacing: "0.08em",
            }}
          >
            {showRecap ? "◀ Back to Board" : "📋 View Recap"}
          </button>
        )}

        {/* Progress bar */}
        <div className="flex-1">
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${totalPicks > 0 ? (completedCount / totalPicks) * 100 : 0}%`,
                background: "linear-gradient(90deg, var(--accent2), var(--accent))",
              }}
            />
          </div>
        </div>

        <span
          className="text-[10px] flex-shrink-0"
          style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}
        >
          {isDraftComplete ? "Done" : `${completedCount + 1} / ${totalPicks}`}
        </span>

        {/* Pause / Resume */}
        {!isDraftComplete && (
          <button
            onClick={() => setPaused((p) => !p)}
            className="px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all flex-shrink-0"
            style={{
              background: paused ? "rgba(255,61,87,0.12)" : "rgba(255,255,255,0.05)",
              border: `1px solid ${paused ? "rgba(255,61,87,0.35)" : "rgba(255,255,255,0.1)"}`,
              color: paused ? "var(--accent2)" : "var(--text3)",
              letterSpacing: "0.08em",
            }}
          >
            {paused ? "▶ Resume" : "⏸ Pause"}
          </button>
        )}

        {/* Skip to my pick */}
        {!isDraftComplete && !isUserTurn && userTeam && !allMode && (
          <button
            onClick={() => {
              setSlots((prevSlots) => {
                let avail = [...availableRef.current];
                const next = [...prevSlots];
                let idx = next.findIndex((s) => s.prospect === null);
                while (idx !== -1 && next[idx].teamAbbr !== userTeam) {
                  const chosen = simulateCpuPick(next[idx].teamAbbr, avail, year, teamNeedsSlider, randomness);
                  if (!chosen || avail.length === 0) break;
                  next[idx] = { ...next[idx], prospect: chosen };
                  avail = avail.filter((p) => !(p.rank === chosen.rank && p.name === chosen.name));
                  idx = next.findIndex((s) => s.prospect === null);
                }
                setAvailable(avail);
                return next;
              });
            }}
            className="px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all flex-shrink-0"
            style={{ background: "rgba(127,255,0,0.07)", border: "1px solid rgba(127,255,0,0.2)", color: "var(--accent3)", letterSpacing: "0.08em" }}
          >
            ⏭ Skip to Mine
          </button>
        )}

        {/* Restart */}
        <button
          onClick={resetDraft}
          className="px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all flex-shrink-0"
          style={{ background: "rgba(255,61,87,0.07)", border: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)", letterSpacing: "0.08em" }}
        >
          ↩ Restart
        </button>
      </div>

      {/* ── Recap screen ── */}
      {showRecap && isDraftComplete && (
        <div className="flex-1 overflow-y-auto p-6" style={{ scrollbarWidth: "thin" }}>
          <div className="max-w-3xl mx-auto">
            {/* Header card */}
            <div className="rounded-xl overflow-hidden mb-6" style={{ border: "1px solid var(--border)" }}>
              <div className="px-5 py-3 flex items-center gap-3" style={{ background: "var(--bg2)", borderBottom: "1px solid var(--border)" }}>
                {!allMode && userTeam && <TeamLogo abbr={userTeam} size={28} />}
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "var(--text3)", fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.12em" }}>
                  {year} Redraft · {rounds}R
                </span>
              </div>

              {/* All picks by round */}
              {Array.from({ length: rounds }, (_, r) => r + 1).map((round) => {
                const roundSlots = slots.filter((s) => s.round === round && s.prospect);
                if (roundSlots.length === 0) return null;
                return (
                  <div key={round}>
                    <div className="px-5 py-2 text-[9px] uppercase tracking-widest font-bold flex items-center gap-2 sticky top-0"
                      style={{ background: "var(--bg)", borderBottom: "1px solid var(--border)", color: "var(--text3)", letterSpacing: "0.12em" }}>
                      <div className="w-1 h-3 rounded-full" style={{ background: "var(--accent2)" }} />
                      Round {round}
                    </div>
                    {roundSlots.map((slot, i) => {
                      const isUser = allMode || slot.teamAbbr === userTeam;
                      return (
                        <div key={slot.pick}
                          className="flex items-center gap-3 px-5 py-2.5 border-b"
                          style={{
                            borderColor: "var(--border)",
                            background: isUser && !allMode ? "rgba(255,61,87,0.03)" : i % 2 === 0 ? "rgba(255,255,255,0.01)" : "transparent",
                            borderLeft: isUser && !allMode ? "2px solid rgba(255,61,87,0.3)" : "2px solid transparent",
                          }}>
                          {/* Pick # */}
                          <span className="w-6 text-[10px] font-bold text-center flex-shrink-0"
                            style={{ color: slot.pick <= 10 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                            {slot.pick}
                          </span>
                          <TeamLogo abbr={slot.teamAbbr} size={22} />
                          <PosBadge pos={slot.prospect!.position} />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold truncate" style={{ color: isUser && !allMode ? "var(--accent2)" : "var(--text)" }}>
                              {slot.prospect!.name}
                            </div>
                            <div className="flex items-center gap-1 text-[9px]" style={{ color: "var(--text3)" }}>
                              {getCollegeLogo(slot.prospect!.college) && (
                                <img src={getCollegeLogo(slot.prospect!.college)!} alt="" width={11} height={11} className="college-logo" style={{ objectFit: "contain", flexShrink: 0 }} />
                              )}
                              {slot.prospect!.college}
                            </div>
                          </div>
                          <span className="text-[9px] flex-shrink-0" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                            #{slot.prospect!.rank}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── MOBILE BODY ── */}
      {!showRecap && (
        <div className="flex md:hidden flex-col flex-1 overflow-hidden">
          {/* Mobile tab bar */}
          <div className="flex border-b flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
            {([
              { key: "board", label: "Draft Board" },
              { key: "pick",  label: isUserTurn ? "⚡ Make Pick" : "Available" },
            ] as const).map(({ key, label }) => (
              <button key={key} onClick={() => setMobileDraftTab(key)}
                className="flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-all"
                style={{
                  color: mobileDraftTab === key ? (key === "pick" && isUserTurn ? "var(--accent2)" : "var(--accent2)") : "var(--text3)",
                  borderBottom: mobileDraftTab === key ? `2px solid var(--accent2)` : "2px solid transparent",
                  background: mobileDraftTab === key && key === "pick" && isUserTurn ? "rgba(255,61,87,0.04)" : "transparent",
                  letterSpacing: "0.1em",
                }}>
                {label}
              </button>
            ))}
          </div>

          {mobileDraftTab === "board" ? (
            <div className="flex flex-col flex-1 overflow-hidden" style={{ background: "var(--bg2)" }}>
              {/* Sub-tabs */}
              <div className="flex border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
                {(["board", "mypicks"] as const).map((tab) => (
                  <button key={tab} onClick={() => setBoardTab(tab)}
                    className="flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all"
                    style={{
                      color: boardTab === tab ? "var(--accent2)" : "var(--text3)",
                      borderBottom: boardTab === tab ? "2px solid var(--accent2)" : "2px solid transparent",
                      background: "transparent", letterSpacing: "0.08em",
                    }}>
                    {tab === "board" ? "All Picks" : `My Picks${myPicks.length > 0 ? ` (${myPicks.length})` : ""}`}
                  </button>
                ))}
              </div>
              {/* Current pick banner */}
              {currentSlot && !isDraftComplete && (
                <div className="flex items-center gap-3 px-4 py-2.5 flex-shrink-0 border-b"
                  style={{ borderColor: "var(--border)", background: isUserTurn ? "rgba(255,61,87,0.06)" : "var(--bg)" }}>
                  <TeamLogo abbr={currentSlot.teamAbbr} size={28} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>On the Clock</div>
                    <div className="text-xs font-bold truncate" style={{ color: isUserTurn ? "var(--accent2)" : "var(--text)" }}>
                      {isUserTurn ? "Your Pick!" : (TEAM_NAMES[currentSlot.teamAbbr] || currentSlot.teamAbbr)}
                    </div>
                  </div>
                  <span className="text-[9px] font-bold" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                    #{currentSlot.pick}
                  </span>
                  {isUserTurn && (
                    <button onClick={() => setMobileDraftTab("pick")}
                      className="px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider"
                      style={{ background: "rgba(255,61,87,0.15)", border: "1px solid rgba(255,61,87,0.4)", color: "var(--accent2)", letterSpacing: "0.06em" }}>
                      Pick →
                    </button>
                  )}
                </div>
              )}
              <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
                {boardTab === "board" ? (
                  Array.from({ length: 7 }, (_, r) => r + 1).map((round) => {
                    const roundSlots = slots.filter((s) => s.round === round);
                    if (roundSlots.length === 0) return null;
                    return (
                      <div key={round}>
                        <div className="px-4 py-2 text-[9px] uppercase tracking-widest font-bold flex items-center gap-2"
                          style={{ color: "var(--text3)", background: "var(--bg)", borderBottom: "1px solid var(--border)", letterSpacing: "0.12em" }}>
                          <div className="w-1 h-3 rounded-full" style={{ background: "var(--accent2)" }} />
                          Round {round}
                        </div>
                        {roundSlots.map((slot) => {
                          const idx = slots.indexOf(slot);
                          const isCurrent = idx === currentSlotIdx && !isDraftComplete;
                          const isUser = slot.teamAbbr === userTeam;
                          return (
                            <div key={slot.pick} className="flex items-center gap-2 px-3 py-2.5 border-b transition-all"
                              style={{
                                borderColor: "var(--border)",
                                background: isCurrent ? (isUserTurn ? "rgba(255,61,87,0.07)" : "rgba(255,255,255,0.02)") : "transparent",
                                borderLeft: isCurrent ? `2px solid ${isUserTurn ? "var(--accent2)" : "var(--border2)"}` : "2px solid transparent",
                              }}>
                              <span className="w-6 text-[10px] font-bold text-center flex-shrink-0"
                                style={{ color: round === 1 && slot.pick <= 10 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                                {slot.pick}
                              </span>
                              <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                                <TeamLogo abbr={slot.teamAbbr} size={18} />
                              </div>
                              <div className="flex-1 min-w-0">
                                {slot.prospect ? (
                                  <div className="flex items-center gap-1">
                                    <PosBadge pos={slot.prospect.position} />
                                    <span className="text-[11px] font-semibold truncate" style={{ color: isUser ? "var(--accent2)" : "var(--text)" }}>
                                      {slot.prospect.name}
                                    </span>
                                  </div>
                                ) : isCurrent && isUserTurn ? (
                                  <span className="text-[10px] italic" style={{ color: "var(--accent2)" }}>Your pick…</span>
                                ) : isCurrent ? (
                                  <span className="text-[10px] italic" style={{ color: "var(--text3)" }}>Simulating…</span>
                                ) : (
                                  <span className="text-[10px] truncate block" style={{ color: "var(--text3)" }}>{TEAM_NAMES[slot.teamAbbr] || slot.teamAbbr}</span>
                                )}
                              </div>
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
                    myPicks.map((slot) => (
                      <div key={slot.pick} className="flex items-center gap-2 px-3 py-3 border-b" style={{ borderColor: "var(--border)" }}>
                        <span className="text-[10px] font-bold w-6 text-center flex-shrink-0" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>{slot.pick}</span>
                        <TeamLogo abbr={slot.teamAbbr} size={18} />
                        {slot.prospect && (
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <PosBadge pos={slot.prospect.position} />
                              <span className="text-xs font-semibold truncate" style={{ color: "var(--text)" }}>{slot.prospect.name}</span>
                            </div>
                            <div className="text-[10px] mt-0.5 truncate" style={{ color: "var(--text3)" }}>{slot.prospect.college}</div>
                          </div>
                        )}
                      </div>
                    ))
                  )
                )}
              </div>
              {/* Mobile action bar */}
              <div className="flex gap-2 px-3 py-2.5 border-t flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
                {!isDraftComplete && (
                  <button onClick={() => setPaused((p) => !p)}
                    className="flex-1 py-2 rounded text-[10px] font-bold uppercase tracking-wider"
                    style={{ background: paused ? "rgba(255,61,87,0.12)" : "rgba(255,255,255,0.05)", border: `1px solid ${paused ? "rgba(255,61,87,0.35)" : "rgba(255,255,255,0.1)"}`, color: paused ? "var(--accent2)" : "var(--text3)", letterSpacing: "0.06em" }}>
                    {paused ? "▶" : "⏸"}
                  </button>
                )}
                {!isDraftComplete && !isUserTurn && userTeam && !allMode && (
                  <button onClick={() => {
                    setSlots((prevSlots) => {
                      let avail = [...availableRef.current];
                      const next = [...prevSlots];
                      let idx = next.findIndex((s) => s.prospect === null);
                      while (idx !== -1 && next[idx].teamAbbr !== userTeam) {
                        const chosen = simulateCpuPick(next[idx].teamAbbr, avail, year, teamNeedsSlider, randomness);
                        if (!chosen || avail.length === 0) break;
                        next[idx] = { ...next[idx], prospect: chosen };
                        avail = avail.filter((p) => !(p.rank === chosen.rank && p.name === chosen.name));
                        idx = next.findIndex((s) => s.prospect === null);
                      }
                      setAvailable(avail);
                      return next;
                    });
                  }}
                    className="flex-1 py-2 rounded text-[10px] font-bold uppercase tracking-wider"
                    style={{ background: "rgba(127,255,0,0.08)", border: "1px solid rgba(127,255,0,0.2)", color: "var(--accent3)", letterSpacing: "0.06em" }}>
                    ⏭ Skip
                  </button>
                )}
                <button onClick={resetDraft}
                  className="py-2 px-3 rounded text-[10px] font-bold uppercase tracking-wider"
                  style={{ background: "rgba(255,61,87,0.07)", border: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)", letterSpacing: "0.06em" }}>
                  ↩
                </button>
              </div>
            </div>
          ) : (
            /* Make Pick tab */
            <div className="flex flex-col flex-1 overflow-hidden" style={{ background: "var(--bg2)" }}>
              <div className="border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
                <div className="flex items-center">
                  {([
                    { key: "all", label: "All" }, { key: "off", label: "Off" },
                    { key: "def", label: "Def" }, { key: "spec", label: "Spec" },
                  ] as { key: "all"|"off"|"def"|"spec"; label: string }[]).map(({ key, label }) => (
                    <button key={key} onClick={() => { setPosFilter(key); setPosSubFilter(null); }}
                      className="px-3 py-3 text-xs font-bold uppercase tracking-wider transition-all"
                      style={{
                        color: posFilter === key && !posSubFilter ? "var(--accent2)" : "var(--text3)",
                        borderBottom: posFilter === key && !posSubFilter ? "2px solid var(--accent2)" : "2px solid transparent",
                        background: "transparent", letterSpacing: "0.1em",
                      }}>
                      {label}
                    </button>
                  ))}
                  <div className="flex-1" />
                  <span className="pr-3 text-[10px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                    {filteredAvailable.length} left
                  </span>
                </div>
                {posFilter !== "all" && (
                  <div className="flex flex-wrap gap-1.5 px-3 pb-2 pt-1">
                    {(posFilter === "off" ? OFFENSE_POS : posFilter === "def" ? DEFENSE_POS : SPEC_POS).map((pos) => {
                      const active = posSubFilter === pos;
                      const color = POS_COLORS[pos] || "#808080";
                      return (
                        <button key={pos} onClick={() => setPosSubFilter(active ? null : pos)}
                          className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-all"
                          style={{
                            background: active ? `${color}22` : "var(--bg)",
                            border: `1px solid ${active ? color : "var(--border)"}`,
                            color: active ? color : "var(--text3)", letterSpacing: "0.08em",
                          }}>
                          {pos}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="px-3 py-2 border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
                <input type="text" placeholder="Search name, position, college…"
                  value={searchQ} onChange={(e) => setSearchQ(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                  style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)" }} />
              </div>
              {isUserTurn && (
                <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-center flex-shrink-0"
                  style={{ background: "rgba(255,61,87,0.08)", borderBottom: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)", letterSpacing: "0.1em" }}>
                  Tap any player to draft them
                </div>
              )}
              <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
                {filteredAvailable.slice(0, 150).map((p, i) => (
                  <div key={`${p.name}-${p.rank}`}
                    onClick={() => {
                      if (isUserTurn && currentSlotIdx !== -1) {
                        makePickForSlot(currentSlotIdx, p);
                        setMobileDraftTab("board");
                      }
                    }}
                    className="flex items-center gap-3 px-3 py-3 border-b transition-all"
                    style={{ borderColor: "var(--border)", cursor: isUserTurn ? "pointer" : "default" }}
                    onTouchStart={(e) => { if (isUserTurn) (e.currentTarget as HTMLDivElement).style.background = "rgba(255,61,87,0.08)"; }}
                    onTouchEnd={(e) => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}>
                    <span className="w-6 text-[10px] font-bold text-right flex-shrink-0"
                      style={{ color: i < 3 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                      {p.rank}.
                    </span>
                    <PosBadge pos={p.position} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold truncate" style={{ color: "var(--text)" }}>{p.name}</div>
                      <div className="text-[10px]" style={{ color: "var(--text3)" }}>{p.college}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Body ── */}
      <div className="hidden md:flex flex-1 overflow-hidden" style={{ display: showRecap ? "none" : undefined }}>

        {/* ── LEFT: Draft board ── */}
        <div
          className="flex flex-col border-r flex-shrink-0"
          style={{ width: 300, borderColor: "var(--border)", background: "var(--bg2)" }}
        >
          {/* Tabs */}
          <div className="flex border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
            {(["board", "mypicks"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setBoardTab(tab)}
                className="flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-all"
                style={{
                  color: boardTab === tab ? "var(--accent2)" : "var(--text3)",
                  borderBottom: boardTab === tab ? "2px solid var(--accent2)" : "2px solid transparent",
                  background: "transparent",
                  letterSpacing: "0.1em",
                  fontFamily: "var(--font-barlow, sans-serif)",
                }}
              >
                {tab === "board" ? "Draft Board" : `My Picks${myPicks.length > 0 ? ` (${myPicks.length})` : ""}`}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
            {boardTab === "board" ? (
              Array.from({ length: 7 }, (_, r) => r + 1).map((round) => {
                const roundSlots = slots.filter((s) => s.round === round);
                if (roundSlots.length === 0) return null;
                return (
                  <div key={round}>
                    <div
                      className="px-4 py-2 text-[9px] uppercase tracking-widest font-bold flex items-center gap-2 sticky top-0 z-10"
                      style={{ color: "var(--text3)", background: "var(--bg)", borderBottom: "1px solid var(--border)", letterSpacing: "0.12em" }}
                    >
                      <div className="w-1 h-3 rounded-full" style={{ background: "var(--accent2)" }} />
                      Round {round}
                    </div>
                    {roundSlots.map((slot) => {
                      const idx = slots.indexOf(slot);
                      const isCurrent = idx === currentSlotIdx && !isDraftComplete;
                      const isUser = slot.teamAbbr === userTeam;
                      return (
                        <div
                          key={slot.pick}
                          className="flex items-center gap-2 px-3 py-2 border-b transition-all"
                          style={{
                            borderColor: "var(--border)",
                            background: isCurrent
                              ? isUserTurn ? "rgba(255,61,87,0.07)" : "rgba(255,255,255,0.02)"
                              : "transparent",
                            borderLeft: isCurrent
                              ? `2px solid ${isUserTurn ? "var(--accent2)" : "var(--border2)"}`
                              : "2px solid transparent",
                          }}
                        >
                          <span
                            className="w-7 text-[10px] font-bold text-center flex-shrink-0"
                            style={{
                              color: round === 1 && slot.pick <= 10 ? "var(--gold)" : "var(--text3)",
                              fontFamily: "var(--font-space-mono, monospace)",
                            }}
                          >
                            {slot.pick}
                          </span>
                          <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                            <TeamLogo abbr={slot.teamAbbr} size={18} />
                          </div>
                          <div className="flex-1 min-w-0">
                            {slot.prospect ? (
                              <div className="flex items-center gap-1">
                                <PosBadge pos={slot.prospect.position} />
                                <span
                                  className="text-[11px] font-semibold truncate"
                                  style={{ color: isUser ? "var(--accent2)" : "var(--text)" }}
                                >
                                  {slot.prospect.name}
                                </span>
                              </div>
                            ) : isCurrent && isUserTurn ? (
                              <span className="text-[10px] italic" style={{ color: "var(--accent2)" }}>Your pick…</span>
                            ) : isCurrent ? (
                              <span className="text-[10px] italic" style={{ color: "var(--text3)" }}>Simulating…</span>
                            ) : (
                              <span className="text-[10px] truncate block" style={{ color: "var(--text3)" }}>
                                {TEAM_NAMES[slot.teamAbbr] || slot.teamAbbr}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })
            ) : (
              myPicks.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 gap-2">
                  <span className="text-xs italic" style={{ color: "var(--text3)" }}>No picks yet</span>
                  {!userTeam && (
                    <span className="text-[10px]" style={{ color: "var(--text3)" }}>Select a team to track your picks</span>
                  )}
                </div>
              ) : (
                myPicks.map((slot) => (
                  <div key={slot.pick} className="flex items-center gap-2 px-3 py-3 border-b" style={{ borderColor: "var(--border)" }}>
                    <span
                      className="text-[10px] font-bold w-7 text-center flex-shrink-0"
                      style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}
                    >
                      {slot.pick}
                    </span>
                    <TeamLogo abbr={slot.teamAbbr} size={18} />
                    {slot.prospect && (
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <PosBadge pos={slot.prospect.position} />
                          <span className="text-xs font-semibold truncate" style={{ color: "var(--text)" }}>
                            {slot.prospect.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] mt-0.5" style={{ color: "var(--text3)" }}>
                          {getCollegeLogo(slot.prospect.college) && <img src={getCollegeLogo(slot.prospect.college)!} alt="" width={12} height={12} className="college-logo" style={{ objectFit: "contain", flexShrink: 0 }} />}
                          {slot.prospect.college}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* ── RIGHT: Available prospects ── */}
        <div className="flex flex-col flex-1" style={{ background: "var(--bg2)" }}>
          {/* Position filter bar */}
          <div className="border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center">
              {([
                { key: "all",  label: "All" },
                { key: "off",  label: "Offense" },
                { key: "def",  label: "Defense" },
                { key: "spec", label: "Special" },
              ] as { key: "all" | "off" | "def" | "spec"; label: string }[]).map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => { setPosFilter(key); setPosSubFilter(null); }}
                  className="px-4 py-3 text-xs font-bold uppercase tracking-wider transition-all"
                  style={{
                    color: posFilter === key && !posSubFilter ? "var(--accent2)" : "var(--text3)",
                    borderBottom: posFilter === key && !posSubFilter ? "2px solid var(--accent2)" : "2px solid transparent",
                    background: "transparent",
                    letterSpacing: "0.1em",
                    fontFamily: "var(--font-barlow, sans-serif)",
                  }}
                >
                  {label}
                </button>
              ))}
              <div className="flex-1" />
              <span className="pr-4 text-[10px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                {filteredAvailable.length} left
              </span>
            </div>

            {/* Position sub-filter pills */}
            {posFilter !== "all" && (
              <div className="flex flex-wrap gap-1.5 px-4 pb-2.5 pt-1">
                {(posFilter === "off" ? OFFENSE_POS : posFilter === "def" ? DEFENSE_POS : SPEC_POS).map((pos) => {
                  const active = posSubFilter === pos;
                  const color = POS_COLORS[pos] || "#808080";
                  const label = pos === "K" ? "Kicker" : pos === "P" ? "Punter" : pos;
                  return (
                    <button
                      key={pos}
                      onClick={() => setPosSubFilter(active ? null : pos)}
                      className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-all"
                      style={{
                        background: active ? `${color}22` : "var(--bg)",
                        border: `1px solid ${active ? color : "var(--border)"}`,
                        color: active ? color : "var(--text3)",
                        letterSpacing: "0.08em",
                      }}
                    >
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
              placeholder="Search name, position, college…"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-xs outline-none"
              style={{
                background: "var(--panel)",
                border: "1px solid var(--border)",
                color: "var(--text)",
                fontFamily: "var(--font-barlow, sans-serif)",
              }}
            />
          </div>

          {/* Prospect rows — click to draft when it's your turn */}
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
            {isUserTurn && (
              <div
                className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-center flex-shrink-0"
                style={{ background: "rgba(255,61,87,0.08)", borderBottom: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)", letterSpacing: "0.1em" }}
              >
                Click any player to draft them
              </div>
            )}
            {filteredAvailable.slice(0, 150).map((p, i) => (
              <div
                key={`${p.name}-${p.rank}`}
                onClick={() => {
                  if (isUserTurn && currentSlotIdx !== -1) makePickForSlot(currentSlotIdx, p);
                }}
                className="flex items-center gap-3 px-4 py-3 border-b transition-all"
                style={{
                  borderColor: "var(--border)",
                  cursor: isUserTurn ? "pointer" : "default",
                }}
                onMouseEnter={(e) => {
                  if (isUserTurn) (e.currentTarget as HTMLDivElement).style.background = "rgba(255,61,87,0.08)";
                  else (e.currentTarget as HTMLDivElement).style.background = "rgba(255,255,255,0.02)";
                }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
              >
                <span
                  className="w-7 text-[10px] font-bold text-right flex-shrink-0"
                  style={{ color: i < 3 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}
                >
                  {p.rank}.
                </span>
                <PosBadge pos={p.position} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate" style={{ color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)" }}>
                    {p.name}
                  </div>
                  <div className="flex items-center gap-1 text-[10px]" style={{ color: "var(--text3)" }}>
                    {getCollegeLogo(p.college) && <img src={getCollegeLogo(p.college)!} alt="" width={12} height={12} className="college-logo" style={{ objectFit: "contain", flexShrink: 0 }} />}
                    {p.college}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
