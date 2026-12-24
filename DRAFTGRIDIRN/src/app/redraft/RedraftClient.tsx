"use client";

import { useState, useEffect } from "react";
import { PauseIcon, PlayIcon, RestartIcon } from "@/components/ui/icons";
import { HISTORICAL_BOARDS, HistoricalProspect } from "@/lib/redraft-boards";
import { teamNeedsByYear, draftOrderByYear, preDraftOrderByYear } from "@/lib/historical-data";
import { AFC_DIVS, NFC_DIVS, TEAM_NAMES } from "@/lib/teams";
import { alpha, getPositionColor, ink, pressable } from "@/lib/utils";
import { CollegeLogo, TeamLogo } from "@/components/ui/Logos";

function PosBadge({ pos }: { pos: string }) {
  const color = getPositionColor(pos).color;
  return (
    <span
      className="text-base leading-tight font-bold px-2 py-0.5 rounded flex-shrink-0 min-w-[48px] text-center"
      style={{
        background: alpha(color, 13),
        border: `1px solid ${alpha(color, 33)}`,
        color: ink(color),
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

function buildDraftSlots(year: number, preDraft: boolean): DraftSlot[] {
  const order = (preDraft && preDraftOrderByYear[year]) || draftOrderByYear[year];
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
        <span className="text-[17px] leading-tight font-semibold" style={{ color: "var(--text2)" }}>{label}</span>
        <span className="text-[17px] leading-tight font-bold" style={{ color }}>{value}</span>
      </div>
      <input
        type="range" aria-label={label} min={0} max={100} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
        style={{
          background: `linear-gradient(to right, ${color} 0%, ${color} ${value}%, var(--border2) ${value}%, var(--border2) 100%)`,
          outline: "none",
        }}
      />
      <div className="flex justify-between mt-1">
        <span className="text-[15px]" style={{ color: "var(--text2)" }}>{leftLabel}</span>
        <span className="text-[15px]" style={{ color: "var(--text2)" }}>{rightLabel}</span>
      </div>
    </div>
  );
}

type Phase = "setup" | "draft";

export default function RedraftPage() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [year, setYear] = useState<number | null>(null);
  const [preDraft, setPreDraft] = useState(false);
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
    if (phase !== "draft" || year === null || isDraftComplete || isUserTurn || currentSlotIdx === -1 || paused) return;

    const delay = speed === "slow" ? 1200 : speed === "normal" ? 300 : speed === "fast" ? 50 : 8;
    const timer = setTimeout(() => {
      if (available.length === 0) return;
      const chosen = simulateCpuPick(slots[currentSlotIdx].teamAbbr, available, year, teamNeedsSlider, 100 - randomness);
      if (chosen) makePickForSlot(currentSlotIdx, chosen);
    }, delay);

    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots, available, phase, speed, paused, year, teamNeedsSlider, randomness]);

  // Simulate every CPU pick up to the user's next turn at once.
  const skipToMyPick = () => {
    if (year === null) return;
    let avail = [...available];
    const next = [...slots];
    for (let i = currentSlotIdx; i !== -1 && i < next.length && next[i].teamAbbr !== userTeam; i++) {
      const chosen = simulateCpuPick(next[i].teamAbbr, avail, year, teamNeedsSlider, 100 - randomness);
      if (!chosen) break;
      next[i] = { ...next[i], prospect: chosen };
      avail = avail.filter((p) => !(p.rank === chosen.rank && p.name === chosen.name));
    }
    setSlots(next);
    setAvailable(avail);
  };

  const enterDraft = () => {
    if (!year || !rounds) return;
    const allSlots = buildDraftSlots(year, preDraft).filter((s) => s.round <= rounds);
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
    const allSlots = year ? buildDraftSlots(year, preDraft) : [];
    const totalPicks = rounds ? allSlots.filter((s) => s.round <= rounds).length : allSlots.length;
    const totalProspects = year ? (HISTORICAL_BOARDS[year]?.length || 0) : 0;

    return (
      <div className="min-h-screen">
        {/* Header */}
        <div
          className="px-4 md:px-8 py-5 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <h1 className="text-3xl font-black" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>
            Redraft <span style={{ color: "var(--accent2)" }}>Simulator</span>
          </h1>
          <p className="text-[17px] leading-snug mt-1.5" style={{ color: "var(--text2)" }}>
            Draft any class from 2016 to 2026 again, knowing how it turned out. Pick your team and the computer drafts for the rest.
          </p>
        </div>

        {/* ── YEAR PICKER — full width, prominent ── */}
        <div className="px-4 md:px-8 py-6 border-b" style={{ borderColor: "var(--border)", background: "rgba(255,61,87,0.02)" }}>
          <div className="flex items-center gap-4 mb-3">
            <h2 className="text-2xl font-bold leading-tight">Pick a draft class</h2>
            {year && (
              <span className="text-[17px] leading-tight">
                {totalProspects} prospects, {allSlots.length} picks
              </span>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {[2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016].map((y) => (
              <button
                key={y}
                onClick={() => setYear(y)}
                className="px-5 min-h-[44px] rounded-lg text-lg font-bold transition"
                style={{
                  background: year === y ? "rgba(255,61,87,0.18)" : "var(--panel)",
                  border: `1px solid ${year === y ? "rgba(255,61,87,0.55)" : "var(--border)"}`,
                  color: year === y ? "var(--accent2)" : "var(--text2)",
                }}
              >
                {y}
              </button>
            ))}
          </div>
          {year && preDraftOrderByYear[year] && (
            <div className="flex items-center gap-x-4 gap-y-2 flex-wrap mt-4">
              <div role="group" aria-label="Pick order" className="flex gap-2">
                {[{ label: "Actual picks", value: false }, { label: "Pre-draft order", value: true }].map(({ label, value }) => (
                  <button
                    key={label}
                    onClick={() => setPreDraft(value)}
                    aria-pressed={preDraft === value}
                    className="px-4 min-h-[44px] rounded-lg text-[17px] font-bold transition"
                    style={{
                      background: preDraft === value ? "rgba(255,61,87,0.18)" : "var(--panel)",
                      border: `1px solid ${preDraft === value ? "rgba(255,61,87,0.55)" : "var(--border)"}`,
                      color: preDraft === value ? "var(--accent2)" : "var(--text2)",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-base" style={{ color: "var(--text2)" }}>
                {preDraft ? "Who held each pick before draft-day trades" : "The team that really made each pick"}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-6 p-4 md:p-8">
          {/* Team grid */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold leading-tight">Pick your team</h2>
                <div className="text-[17px] leading-tight mt-1" style={{ color: "var(--text2)" }}>
                  {allMode ? "You pick for all 32 teams" : userTeam ? TEAM_NAMES[userTeam] : "No team selected"}
                </div>
              </div>
              <button
                onClick={() => { setAllMode((m) => !m); setUserTeam(null); }}
                className="flex items-center gap-2 px-3 min-h-[44px] rounded text-[17px] font-semibold transition flex-shrink-0"
                style={{
                  background: allMode ? "rgba(255,61,87,0.15)" : "var(--tint)",
                  border: `1px solid ${allMode ? "rgba(255,61,87,0.4)" : "var(--border)"}`,
                  color: allMode ? "var(--accent2)" : "var(--text2)",
                }}
              >
                <span
                  className="w-8 h-4 rounded-full relative transition inline-block flex-shrink-0"
                  style={{ background: allMode ? "var(--accent2)" : "var(--border2)" }}
                >
                  <span
                    className="absolute top-0.5 w-3 h-3 rounded-full transition"
                    style={{ background: "#fff", left: allMode ? "calc(100% - 14px)" : "2px" }}
                  />
                </span>
                All 32
              </button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 md:gap-5">
              {/* AFC */}
              <div>
                <div
                  className="text-center text-lg leading-tight font-bold py-2 rounded-t mb-3"
                  style={{ background: "rgba(220,40,40,0.12)", border: "1px solid rgba(220,40,40,0.25)", color: "#e05050" }}
                >
                  AFC
                </div>
                <div className="space-y-4">
                  {AFC_DIVS.map(({ div, teams }) => (
                    <div key={div}>
                      <div className="text-base leading-tight mb-1.5 px-1" style={{ color: "var(--text2)" }}>{div}</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {teams.map((abbr) => {
                          const active = userTeam === abbr;
                          return (
                            <button
                              key={abbr}
                              onClick={() => setUserTeam(active ? null : abbr)}
                              title={TEAM_NAMES[abbr]}
                              className="flex flex-col items-center justify-center p-2 rounded-lg transition duration-150"
                              style={{
                                background: active ? "rgba(255,61,87,0.12)" : "var(--panel)",
                                border: `2px solid ${active ? "rgba(255,61,87,0.5)" : "var(--border)"}`,
                                minHeight: 60,
                              }}
                            >
                              <span className="scale-[1.35]"><TeamLogo abbr={abbr} size={32} /></span>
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
                  className="text-center text-lg leading-tight font-bold py-2 rounded-t mb-3"
                  style={{ background: "rgba(30,60,180,0.12)", border: "1px solid rgba(30,60,180,0.3)", color: "#6080e0" }}
                >
                  NFC
                </div>
                <div className="space-y-4">
                  {NFC_DIVS.map(({ div, teams }) => (
                    <div key={div}>
                      <div className="text-base leading-tight mb-1.5 px-1" style={{ color: "var(--text2)" }}>{div}</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {teams.map((abbr) => {
                          const active = userTeam === abbr;
                          return (
                            <button
                              key={abbr}
                              onClick={() => setUserTeam(active ? null : abbr)}
                              title={TEAM_NAMES[abbr]}
                              className="flex flex-col items-center justify-center p-2 rounded-lg transition duration-150"
                              style={{
                                background: active ? "rgba(255,61,87,0.12)" : "var(--panel)",
                                border: `2px solid ${active ? "rgba(255,61,87,0.5)" : "var(--border)"}`,
                                minHeight: 60,
                              }}
                            >
                              <span className="scale-[1.35]"><TeamLogo abbr={abbr} size={32} /></span>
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
          <div className="w-full md:w-80 flex-shrink-0">
            <div className="rounded-xl p-6 space-y-5 sticky top-6" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>

              <h2 className="text-2xl font-bold leading-tight">Draft settings</h2>

              {/* ── ROUNDS ── */}
              <div>
                <div className="text-[17px] leading-tight font-semibold mb-2" style={{ color: "var(--text2)" }}>
                  Rounds
                </div>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((r) => (
                    <button
                      key={r}
                      onClick={() => setRounds(r)}
                      className="flex-1 h-11 rounded-lg text-lg font-bold transition"
                      style={{
                        background: rounds === r ? "var(--accent2)" : "var(--bg2)",
                        border: `1px solid ${rounds === r ? "var(--accent2)" : "var(--border)"}`,
                        color: rounds === r ? "#fff" : "var(--text2)",
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* CPU speed */}
              <div>
                <div className="text-[17px] leading-tight font-semibold mb-2" style={{ color: "var(--text2)" }}>
                  Speed
                </div>
                <div className="flex gap-1.5">
                  {(["slow", "normal", "fast", "lightspeed"] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSpeed(s)}
                      className="flex-auto px-1.5 min-h-[44px] rounded-lg text-[17px] leading-tight font-semibold capitalize transition"
                      style={{
                        background: speed === s ? (s === "lightspeed" ? "rgba(255,215,0,0.12)" : "rgba(0,229,255,0.12)") : "var(--bg2)",
                        border: `1px solid ${speed === s ? (s === "lightspeed" ? "rgba(255,215,0,0.5)" : "rgba(0,229,255,0.4)") : "var(--border)"}`,
                        color: speed === s ? (s === "lightspeed" ? "var(--gold)" : "var(--accent)") : "var(--text2)",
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
                label="Team needs"
                leftLabel="Best player"
                rightLabel="Biggest need"
                value={teamNeedsSlider}
                onChange={setTeamNeedsSlider}
                color="var(--accent)"
              />

              {/* Summary */}
              <div className="rounded-lg px-4 py-3 space-y-1.5" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
                {[
                  { label: "Class",     value: year ? String(year) : "None" },
                  ...(year && preDraftOrderByYear[year] ? [{ label: "Order", value: preDraft ? "Pre-draft" : "Actual" }] : []),
                  { label: "Rounds",    value: String(rounds) },
                  ...(year ? [{ label: "Picks", value: String(totalPicks) }] : []),
                  { label: "Your team", value: allMode ? "All 32" : userTeam ? TEAM_NAMES[userTeam] : "None" },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-center">
                    <span className="text-[17px] leading-tight" style={{ color: "var(--text2)" }}>{label}</span>
                    <span className="text-[17px] leading-tight font-bold">{value}</span>
                  </div>
                ))}
              </div>

              {/* Start button */}
              <button
                onClick={enterDraft}
                disabled={!canEnter}
                className="w-full py-2.5 rounded-xl font-bold transition duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: canEnter ? "var(--accent2)" : "var(--bg2)",
                  border: `1px solid ${canEnter ? "var(--accent2)" : "var(--border)"}`,
                  color: canEnter ? "#fff" : "var(--text2)",
                  fontSize: "20px",
                }}
              >
                {!year ? "Pick a class first" : (!allMode && !userTeam) ? "Pick a team first" : "Start the redraft"}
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
        height: "calc(100dvh - 56px)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ── Slim progress header ── */}
      <div
        className="px-4 md:px-6 py-2.5 border-b flex items-center gap-2.5 md:gap-4 flex-shrink-0"
        style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
      >
        <span
          className="text-[17px] font-bold flex-shrink-0"
          style={{ color: "var(--accent2)" }}
        >
          {year} redraft
        </span>

        {/* On the clock */}
        {currentSlot && !isDraftComplete && (
          <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
            <TeamLogo abbr={currentSlot.teamAbbr} size={22} />
            <span
              className="text-[17px] font-bold"
              style={{ color: isUserTurn ? "var(--accent2)" : "var(--text2)" }}
            >
              {TEAM_NAMES[currentSlot.teamAbbr] ?? currentSlot.teamAbbr}
            </span>
            <span className="text-base leading-tight" style={{ color: "var(--text2)" }}>
              pick {currentSlot.pick}
            </span>
            {isUserTurn && (
              <span
                className="text-[17px] font-bold px-2 py-0.5 rounded"
                style={{ background: "rgba(255,61,87,0.12)", color: "var(--accent2)", border: "1px solid rgba(255,61,87,0.3)" }}
              >
                Your pick
              </span>
            )}
          </div>
        )}
        {isDraftComplete && (
          <button
            onClick={() => setShowRecap((v) => !v)}
            className="px-3.5 min-h-[44px] rounded text-[17px] leading-tight font-bold transition flex-shrink-0"
            style={{
              background: showRecap ? "rgba(127,255,0,0.12)" : "rgba(127,255,0,0.07)",
              border: `1px solid ${showRecap ? "rgba(127,255,0,0.4)" : "rgba(127,255,0,0.2)"}`,
              color: "var(--accent3)",
            }}
          >
            {showRecap ? "Back to the board" : "See all picks"}
          </button>
        )}

        {/* Progress bar */}
        <div className="flex-1">
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
            <div
              className="h-full rounded-full transition duration-300"
              style={{
                width: `${totalPicks > 0 ? (completedCount / totalPicks) * 100 : 0}%`,
                background: "var(--accent2)",
              }}
            />
          </div>
        </div>

        <span
          className="text-[17px] flex-shrink-0"
          style={{ color: "var(--text2)" }}
        >
          {!isDraftComplete && `Pick ${completedCount + 1} of ${totalPicks}`}
        </span>

        {/* Pause / Resume */}
        {!isDraftComplete && (
          <button
            onClick={() => setPaused((p) => !p)}
            className="hidden lg:block px-3.5 min-h-[44px] rounded text-[17px] leading-tight font-bold transition flex-shrink-0"
            style={{
              background: paused ? "rgba(255,61,87,0.12)" : "var(--tint)",
              border: `1px solid ${paused ? "rgba(255,61,87,0.35)" : "var(--tint)"}`,
              color: paused ? "var(--accent2)" : "var(--text3)",
            }}
          >
            {paused ? "Resume" : "Pause"}
          </button>
        )}

        {/* Skip to my pick */}
        {!isDraftComplete && !isUserTurn && userTeam && !allMode && (
          <button
            onClick={skipToMyPick}
            className="hidden lg:block px-3.5 min-h-[44px] rounded text-[17px] leading-tight font-bold transition flex-shrink-0"
            style={{ background: "rgba(127,255,0,0.07)", border: "1px solid rgba(127,255,0,0.2)", color: "var(--accent3)" }}
          >
            Skip to my pick
          </button>
        )}

        {/* Restart */}
        <button
          onClick={resetDraft}
          className={`${showRecap ? "" : "hidden lg:block "}px-3.5 min-h-[44px] rounded text-[17px] leading-tight font-bold transition flex-shrink-0`}
          style={{ background: "rgba(255,61,87,0.07)", border: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)" }}
        >
          Restart
        </button>
      </div>

      {/* ── Recap screen ── */}
      {showRecap && isDraftComplete && (
        <div className="flex-1 overflow-y-auto p-3 md:p-6" style={{ scrollbarWidth: "thin" }}>
          <div className="max-w-3xl mx-auto">
            {/* Header card */}
            <div className="rounded-xl overflow-hidden mb-6" style={{ border: "1px solid var(--border)" }}>
              <div className="px-5 py-3 flex items-center gap-3" style={{ background: "var(--bg2)", borderBottom: "1px solid var(--border)" }}>
                {!allMode && userTeam && <TeamLogo abbr={userTeam} size={28} />}
                <span className="text-[17px] font-bold" style={{ color: "var(--text2)" }}>
                  {year} redraft, {rounds} {rounds === 1 ? "round" : "rounds"}
                </span>
              </div>

              {/* All picks by round */}
              {Array.from({ length: rounds }, (_, r) => r + 1).map((round) => {
                const roundSlots = slots.filter((s) => s.round === round && s.prospect);
                if (roundSlots.length === 0) return null;
                return (
                  <div key={round}>
                    <div className="px-5 py-2 text-[17px] leading-tight font-bold flex items-center gap-2 sticky top-0"
                      style={{ background: "var(--bg)", borderBottom: "1px solid var(--border)", color: "var(--text2)" }}>
                      <div className="w-1 h-3 rounded-full" style={{ background: "var(--accent2)" }} />
                      Round {round}
                    </div>
                    {roundSlots.map((slot, i) => {
                      const isUser = allMode || slot.teamAbbr === userTeam;
                      return (
                        <div key={slot.pick}
                          className="flex items-center gap-3 px-3 md:px-5 py-2.5 border-b"
                          style={{
                            borderColor: "var(--border)",
                            background: isUser && !allMode ? "rgba(255,61,87,0.03)" : i % 2 === 0 ? "var(--tint)" : "transparent",
                            borderLeft: isUser && !allMode ? "2px solid rgba(255,61,87,0.3)" : "2px solid transparent",
                          }}>
                          {/* Pick # */}
                          <span className="w-8 text-lg leading-none font-bold text-center flex-shrink-0"
                            style={{ color: slot.pick <= 10 ? "var(--gold)" : "var(--text3)" }}>
                            {slot.pick}
                          </span>
                          <TeamLogo abbr={slot.teamAbbr} size={28} />
                          <PosBadge pos={slot.prospect!.position} />
                          <div className="flex-1 min-w-0">
                            <div className="text-[17px] leading-tight font-bold truncate" style={{ color: isUser && !allMode ? "var(--accent2)" : "var(--text)" }}>
                              {slot.prospect!.name}
                            </div>
                            <div className="flex items-center gap-1.5 text-base leading-tight" style={{ color: "var(--text2)" }}>
                              <CollegeLogo school={slot.prospect!.college} size={18} />
                              {slot.prospect!.college}
                            </div>
                          </div>
                          <span className="hidden lg:block text-[17px] flex-shrink-0" style={{ color: "var(--text2)" }}>
                            Ranked {slot.prospect!.rank}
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
        <div className="flex lg:hidden flex-col flex-1 overflow-hidden">
          {/* Mobile tab bar */}
          <div className="flex border-b flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
            {([
              { key: "board", label: "Draft board" },
              { key: "pick",  label: isUserTurn ? "Make your pick" : "Available" },
            ] as const).map(({ key, label }) => (
              <button key={key} onClick={() => setMobileDraftTab(key)}
                className="flex-1 py-2.5 text-lg leading-tight font-bold transition"
                style={{
                  color: mobileDraftTab === key ? (key === "pick" && isUserTurn ? "var(--accent2)" : "var(--accent2)") : "var(--text3)",
                  borderBottom: mobileDraftTab === key ? `2px solid var(--accent2)` : "2px solid transparent",
                  background: mobileDraftTab === key && key === "pick" && isUserTurn ? "rgba(255,61,87,0.04)" : "transparent",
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
                    className="flex-1 py-2.5 text-lg leading-tight font-bold transition"
                    style={{
                      color: boardTab === tab ? "var(--accent2)" : "var(--text3)",
                      borderBottom: boardTab === tab ? "2px solid var(--accent2)" : "2px solid transparent",
                      background: "transparent", 
                    }}>
                    {tab === "board" ? "All picks" : `My picks${myPicks.length > 0 ? ` (${myPicks.length})` : ""}`}
                  </button>
                ))}
              </div>
              {/* Current pick banner */}
              {currentSlot && !isDraftComplete && (
                <div className="flex items-center gap-3 px-4 py-2.5 flex-shrink-0 border-b"
                  style={{ borderColor: "var(--border)", background: isUserTurn ? "rgba(255,61,87,0.06)" : "var(--bg)" }}>
                  <TeamLogo abbr={currentSlot.teamAbbr} size={28} />
                  <div className="flex-1 min-w-0">
                    <div className="text-base leading-tight" style={{ color: "var(--text2)" }}>On the clock</div>
                    <div className="text-[17px] font-bold truncate" style={{ color: isUserTurn ? "var(--accent2)" : "var(--text)" }}>
                      {isUserTurn ? "Your pick" : (TEAM_NAMES[currentSlot.teamAbbr] || currentSlot.teamAbbr)}
                    </div>
                  </div>
                  <span className="text-[17px] font-bold" style={{ color: "var(--text2)" }}>
                    #{currentSlot.pick}
                  </span>
                  {isUserTurn && (
                    <button onClick={() => setMobileDraftTab("pick")}
                      className="px-3.5 min-h-[44px] rounded text-[17px] leading-tight font-bold"
                      style={{ background: "rgba(255,61,87,0.15)", border: "1px solid rgba(255,61,87,0.4)", color: "var(--accent2)" }}>
                      Make it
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
                        <div className="px-4 py-2 text-[17px] leading-tight font-bold flex items-center gap-2"
                          style={{ color: "var(--text2)", background: "var(--bg)", borderBottom: "1px solid var(--border)" }}>
                          <div className="w-1 h-3 rounded-full" style={{ background: "var(--accent2)" }} />
                          Round {round}
                        </div>
                        {roundSlots.map((slot) => {
                          const idx = slots.indexOf(slot);
                          const isCurrent = idx === currentSlotIdx && !isDraftComplete;
                          const isUser = slot.teamAbbr === userTeam;
                          return (
                            <div key={slot.pick} className="flex items-center gap-2 px-3 py-2.5 border-b transition"
                              style={{
                                borderColor: "var(--border)",
                                background: isCurrent ? (isUserTurn ? "rgba(255,61,87,0.07)" : "var(--tint)") : "transparent",
                                borderLeft: isCurrent ? `2px solid ${isUserTurn ? "var(--accent2)" : "var(--border2)"}` : "2px solid transparent",
                              }}>
                              <span className="w-8 text-lg leading-none font-bold text-center flex-shrink-0"
                                style={{ color: round === 1 && slot.pick <= 10 ? "var(--gold)" : "var(--text3)" }}>
                                {slot.pick}
                              </span>
                              <div className="w-7 h-7 flex-shrink-0 flex items-center justify-center">
                                <TeamLogo abbr={slot.teamAbbr} size={24} />
                              </div>
                              <div className="flex-1 min-w-0">
                                {slot.prospect ? (
                                  <div className="flex items-center gap-2">
                                    <PosBadge pos={slot.prospect.position} />
                                    <span className="text-[17px] leading-tight font-bold truncate" style={{ color: isUser ? "var(--accent2)" : "var(--text)" }}>
                                      {slot.prospect.name}
                                    </span>
                                  </div>
                                ) : isCurrent && isUserTurn ? (
                                  <span className="text-[17px]" style={{ color: "var(--accent2)" }}>Your pick…</span>
                                ) : isCurrent ? (
                                  <span className="text-base leading-tight" style={{ color: "var(--text2)" }}>Simulating…</span>
                                ) : (
                                  <span className="text-[17px] truncate block" style={{ color: "var(--text2)" }}>{TEAM_NAMES[slot.teamAbbr] || slot.teamAbbr}</span>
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
                      <span className="text-base leading-tight" style={{ color: "var(--text2)" }}>No picks yet</span>
                    </div>
                  ) : (
                    myPicks.map((slot) => (
                      <div key={slot.pick} className="flex items-center gap-2 px-3 py-3 border-b" style={{ borderColor: "var(--border)" }}>
                        <span className="text-lg leading-none font-bold w-8 text-center flex-shrink-0" style={{ color: "var(--text2)" }}>{slot.pick}</span>
                        <TeamLogo abbr={slot.teamAbbr} size={26} />
                        {slot.prospect && (
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <PosBadge pos={slot.prospect.position} />
                              <span className="text-[17px] leading-tight font-bold truncate" style={{ color: "var(--text)" }}>{slot.prospect.name}</span>
                            </div>
                            <div className="text-base leading-tight mt-0.5 truncate" style={{ color: "var(--text2)" }}>{slot.prospect.college}</div>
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
                    className="flex flex-1 items-center justify-center gap-2 py-2 rounded text-[17px] font-bold"
                    style={{ background: paused ? "rgba(255,61,87,0.12)" : "var(--tint)", border: `1px solid ${paused ? "rgba(255,61,87,0.35)" : "var(--tint)"}`, color: paused ? "var(--accent2)" : "var(--text3)" }}>
                    {paused ? <PlayIcon /> : <PauseIcon />}
                    {paused ? "Resume" : "Pause"}
                  </button>
                )}
                {!isDraftComplete && !isUserTurn && userTeam && !allMode && (
                  <button onClick={skipToMyPick}
                    className="flex-1 min-h-[44px] rounded text-[17px] font-bold"
                    style={{ background: "rgba(127,255,0,0.08)", border: "1px solid rgba(127,255,0,0.2)", color: "var(--accent3)" }}>
                    Skip to my pick
                  </button>
                )}
                <button onClick={resetDraft} aria-label="Restart"
                  className="py-2 px-3 min-h-[44px] rounded text-[17px] font-bold"
                  style={{ background: "rgba(255,61,87,0.07)", border: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)" }}>
                  <RestartIcon />
                </button>
              </div>
            </div>
          ) : (
            /* Make Pick tab */
            <div className="flex flex-col flex-1 overflow-hidden" style={{ background: "var(--bg2)" }}>
              <div className="border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
                <div className="flex items-center">
                  {([
                    { key: "all", label: "All" }, { key: "off", label: "Offense" },
                    { key: "def", label: "Defense" }, { key: "spec", label: "Special teams" },
                  ] as { key: "all"|"off"|"def"|"spec"; label: string }[]).map(({ key, label }) => (
                    <button key={key} onClick={() => { setPosFilter(key); setPosSubFilter(null); }}
                      className="px-3 py-2.5 text-lg leading-tight font-bold transition"
                      style={{
                        color: posFilter === key && !posSubFilter ? "var(--accent2)" : "var(--text3)",
                        borderBottom: posFilter === key && !posSubFilter ? "2px solid var(--accent2)" : "2px solid transparent",
                        background: "transparent", 
                      }}>
                      {label}
                    </button>
                  ))}
                </div>
                {posFilter !== "all" && (
                  <div className="flex flex-wrap gap-1.5 px-3 pb-2 pt-1">
                    {(posFilter === "off" ? OFFENSE_POS : posFilter === "def" ? DEFENSE_POS : SPEC_POS).map((pos) => {
                      const active = posSubFilter === pos;
                      const color = getPositionColor(pos).color;
                      return (
                        <button key={pos} onClick={() => setPosSubFilter(active ? null : pos)}
                          className="px-3 py-1.5 rounded text-[17px] leading-tight font-bold transition"
                          style={{
                            background: active ? alpha(color, 13) : "var(--bg)",
                            border: `1px solid ${active ? color : "var(--border)"}`,
                            color: active ? ink(color) : "var(--text3)", 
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
                  className="w-full px-3 py-2 rounded-lg text-[17px] leading-tight"
                  style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)" }} />
              </div>
              {isUserTurn && (
                <div className="px-4 py-2 text-[17px] font-bold text-center flex-shrink-0"
                  style={{ background: "rgba(255,61,87,0.08)", borderBottom: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)" }}>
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
                    className="flex items-center gap-3 px-3 py-3 border-b transition"
                    style={{ borderColor: "var(--border)", cursor: isUserTurn ? "pointer" : "default" }}
                    onTouchStart={(e) => { if (isUserTurn) (e.currentTarget as HTMLDivElement).style.background = "rgba(255,61,87,0.08)"; }}
                    onTouchEnd={(e) => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}>
                    <span className="w-8 text-lg leading-none font-bold text-right flex-shrink-0"
                      style={{ color: i < 3 ? "var(--gold)" : "var(--text3)" }}>
                      {p.rank}
                    </span>
                    <PosBadge pos={p.position} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xl leading-tight font-bold truncate" style={{ color: "var(--text)" }}>{p.name}</div>
                      <div className="text-base leading-tight" style={{ color: "var(--text2)" }}>{p.college}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Body ── */}
      <div className="hidden lg:flex flex-1 overflow-hidden" style={{ display: showRecap ? "none" : undefined }}>

        {/* ── LEFT: Draft board ── */}
        <div
          className="flex flex-col border-r flex-shrink-0"
          style={{ width: 340, borderColor: "var(--border)", background: "var(--bg2)" }}
        >
          {/* Tabs */}
          <div className="flex border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
            {(["board", "mypicks"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setBoardTab(tab)}
                className="flex-1 py-2.5 text-lg leading-tight font-bold transition"
                style={{
                  color: boardTab === tab ? "var(--accent2)" : "var(--text3)",
                  borderBottom: boardTab === tab ? "2px solid var(--accent2)" : "2px solid transparent",
                  background: "transparent",
                }}
              >
                {tab === "board" ? "Draft board" : `My picks${myPicks.length > 0 ? ` (${myPicks.length})` : ""}`}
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
                      className="px-4 py-2 text-[17px] leading-tight font-bold flex items-center gap-2 sticky top-0 z-10"
                      style={{ color: "var(--text2)", background: "var(--bg)", borderBottom: "1px solid var(--border)" }}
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
                          className="flex items-center gap-2 px-3 py-2 border-b transition"
                          style={{
                            borderColor: "var(--border)",
                            background: isCurrent
                              ? isUserTurn ? "rgba(255,61,87,0.07)" : "var(--tint)"
                              : "transparent",
                            borderLeft: isCurrent
                              ? `2px solid ${isUserTurn ? "var(--accent2)" : "var(--border2)"}`
                              : "2px solid transparent",
                          }}
                        >
                          <span
                            className="w-8 text-lg leading-none font-bold text-center flex-shrink-0"
                            style={{
                              color: round === 1 && slot.pick <= 10 ? "var(--gold)" : "var(--text3)",
                            }}
                          >
                            {slot.pick}
                          </span>
                          <div className="w-7 h-7 flex-shrink-0 flex items-center justify-center">
                            <TeamLogo abbr={slot.teamAbbr} size={26} />
                          </div>
                          <div className="flex-1 min-w-0">
                            {slot.prospect ? (
                              <div className="flex items-center gap-2">
                                <PosBadge pos={slot.prospect.position} />
                                <span
                                  className="text-[17px] leading-tight font-bold truncate"
                                  style={{ color: isUser ? "var(--accent2)" : "var(--text)" }}
                                >
                                  {slot.prospect.name}
                                </span>
                              </div>
                            ) : isCurrent && isUserTurn ? (
                              <span className="text-[17px]" style={{ color: "var(--accent2)" }}>Your pick…</span>
                            ) : isCurrent ? (
                              <span className="text-base leading-tight" style={{ color: "var(--text2)" }}>Simulating…</span>
                            ) : (
                              <span className="text-[17px] truncate block" style={{ color: "var(--text2)" }}>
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
                  <span className="text-base leading-tight" style={{ color: "var(--text2)" }}>No picks yet</span>
                  {!userTeam && (
                    <span className="text-base leading-tight" style={{ color: "var(--text2)" }}>Select a team to track your picks</span>
                  )}
                </div>
              ) : (
                myPicks.map((slot) => (
                  <div key={slot.pick} className="flex items-center gap-2 px-3 py-3 border-b" style={{ borderColor: "var(--border)" }}>
                    <span
                      className="text-lg leading-none font-bold w-8 text-center flex-shrink-0"
                      style={{ color: "var(--text2)" }}
                    >
                      {slot.pick}
                    </span>
                    <TeamLogo abbr={slot.teamAbbr} size={26} />
                    {slot.prospect && (
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <PosBadge pos={slot.prospect.position} />
                          <span className="text-[17px] leading-tight font-bold truncate" style={{ color: "var(--text)" }}>
                            {slot.prospect.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-base leading-tight mt-0.5" style={{ color: "var(--text2)" }}>
                          <CollegeLogo school={slot.prospect!.college} size={18} />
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
        <div className="flex min-w-0 flex-col flex-1" style={{ background: "var(--bg2)" }}>
          {/* Position filter bar */}
          <div className="border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center">
              {([
                { key: "all",  label: "All" },
                { key: "off",  label: "Offense" },
                { key: "def",  label: "Defense" },
                { key: "spec", label: "Special teams" },
              ] as { key: "all" | "off" | "def" | "spec"; label: string }[]).map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => { setPosFilter(key); setPosSubFilter(null); }}
                  className="px-4 py-2.5 text-lg leading-tight font-bold transition"
                  style={{
                    color: posFilter === key && !posSubFilter ? "var(--accent2)" : "var(--text3)",
                    borderBottom: posFilter === key && !posSubFilter ? "2px solid var(--accent2)" : "2px solid transparent",
                    background: "transparent",
                  }}
                >
                  {label}
                </button>
              ))}
              <div className="flex-1" />
              <span className="pr-4 text-base leading-tight" style={{ color: "var(--text2)" }}>
                {filteredAvailable.length} left
              </span>
            </div>

            {/* Position sub-filter pills */}
            {posFilter !== "all" && (
              <div className="flex flex-wrap gap-1.5 px-4 pb-2.5 pt-1">
                {(posFilter === "off" ? OFFENSE_POS : posFilter === "def" ? DEFENSE_POS : SPEC_POS).map((pos) => {
                  const active = posSubFilter === pos;
                  const color = getPositionColor(pos).color;
                  const label = pos === "K" ? "Kicker" : pos === "P" ? "Punter" : pos;
                  return (
                    <button
                      key={pos}
                      onClick={() => setPosSubFilter(active ? null : pos)}
                      className="px-3 py-1.5 rounded text-[17px] leading-tight font-bold transition"
                      style={{
                        background: active ? alpha(color, 13) : "var(--bg)",
                        border: `1px solid ${active ? color : "var(--border)"}`,
                        color: active ? ink(color) : "var(--text3)",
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
              className="w-full px-3 py-2 rounded-lg text-[17px] leading-tight"
              style={{
                background: "var(--panel)",
                border: "1px solid var(--border)",
                color: "var(--text)",
              }}
            />
          </div>

          {/* Prospect rows — click to draft when it's your turn */}
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
            {isUserTurn && (
              <div
                className="px-4 py-2 text-[17px] font-bold text-center flex-shrink-0"
                style={{ background: "rgba(255,61,87,0.08)", borderBottom: "1px solid rgba(255,61,87,0.2)", color: "var(--accent2)" }}
              >
                Click any player to draft them
              </div>
            )}
            {filteredAvailable.slice(0, 150).map((p, i) => (
              <div
                key={`${p.name}-${p.rank}`}
                {...(isUserTurn && currentSlotIdx !== -1 ? pressable(() => makePickForSlot(currentSlotIdx, p)) : {})}
                className="flex items-center gap-3 px-4 py-3 border-b transition"
                style={{
                  borderColor: "var(--border)",
                  cursor: isUserTurn ? "pointer" : "default",
                }}
                onMouseEnter={(e) => {
                  if (isUserTurn) (e.currentTarget as HTMLDivElement).style.background = "rgba(255,61,87,0.08)";
                  else (e.currentTarget as HTMLDivElement).style.background = "var(--tint)";
                }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
              >
                <span
                  className="w-8 text-lg leading-none font-bold text-right flex-shrink-0"
                  style={{ color: i < 3 ? "var(--gold)" : "var(--text3)" }}
                >
                  {p.rank}
                </span>
                <PosBadge pos={p.position} />
                <div className="flex-1 min-w-0">
                  <div className="text-xl leading-tight font-bold truncate" style={{ color: "var(--text)" }}>
                    {p.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-base leading-tight" style={{ color: "var(--text2)" }}>
                    <CollegeLogo school={p.college} size={18} />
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
