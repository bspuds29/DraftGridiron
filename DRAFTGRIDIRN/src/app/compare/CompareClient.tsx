"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Prospect, Position } from "@/types";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import headshotMap from "@/lib/cfbd-headshots.json";
import cfbdStats from "@/lib/cfbd-stats.json";
import { getCollegeLogo } from "@/lib/college-logos";
import {
  formatHeight,
  formatForty,
  formatRAS,
  formatMeasurement,
} from "@/lib/utils";
import PositionBadge from "@/components/ui/PositionBadge";

// ─── Position color helper ───────────────────────────────────────────────────
function getPosColor(pos: string): string {
  const map: Record<string, string> = {
    QB: "#ff6b35",
    RB: "#ff69b4",
    WR: "#00e5ff",
    TE: "#ffd700",
    OT: "#a855f7",
    IOL: "#a855f7",
    EDGE: "#ff3d57",
    DL: "#ff8c00",
    LB: "#ffa500",
    CB: "#7fff00",
    S: "#00c882",
    K: "#8fa3bf",
    P: "#8fa3bf",
    LS: "#6b7f9a",
  };
  return map[pos] || "#00e5ff";
}

const headshotData = headshotMap as Record<string, string>;

// ─── Stats types & data ───────────────────────────────────────────────────────
type StatRecord = Record<string, number | null | undefined>;
interface PlayerStatsEntry {
  statsByYear?: Record<string, StatRecord>;
  career?: StatRecord;
  mostRecentYear?: number;
}
const statsData = cfbdStats as unknown as Record<string, PlayerStatsEntry>;

type PosGroup = "QB" | "RB" | "WR_TE" | "DEF" | "K" | "OTHER";

function getPosGroup(pos: Position): PosGroup {
  if (pos === "QB") return "QB";
  if (pos === "RB") return "RB";
  if (pos === "WR" || pos === "TE") return "WR_TE";
  if (["EDGE", "DL", "LB", "CB", "S"].includes(pos)) return "DEF";
  if (pos === "K") return "K";
  return "OTHER";
}

function getSharedGroup(players: Prospect[]): PosGroup | null {
  if (players.length < 2) return null;
  const groups = players.map((p) => getPosGroup(p.position));
  const first = groups[0];
  if (groups.every((g) => g === first) && first !== "OTHER") return first;
  return null;
}

interface StatRow { label: string; key: string; lowerIsBetter?: boolean; isPercent?: boolean; }

const QB_STATS: StatRow[] = [
  { label: "Completions", key: "completions" },
  { label: "Attempts", key: "attempts" },
  { label: "Comp %", key: "pct", isPercent: true },
  { label: "Pass Yards", key: "yards" },
  { label: "TDs", key: "tds" },
  { label: "INTs", key: "ints", lowerIsBetter: true },
  { label: "YPA", key: "ypa" },
];
const RB_STATS: StatRow[] = [
  { label: "Carries", key: "carries" },
  { label: "Rush Yards", key: "rush_yds" },
  { label: "Rush Avg", key: "rush_avg" },
  { label: "Rush TDs", key: "rush_tds" },
  { label: "Receptions", key: "receptions" },
  { label: "Rec Yards", key: "rec_yds" },
  { label: "Rec TDs", key: "rec_tds" },
];
const WR_TE_STATS: StatRow[] = [
  { label: "Receptions", key: "receptions" },
  { label: "Rec Yards", key: "rec_yds" },
  { label: "Rec Avg", key: "rec_avg" },
  { label: "Rec TDs", key: "rec_tds" },
];
const DEF_STATS: StatRow[] = [
  { label: "Tackles", key: "tackles" },
  { label: "Solo", key: "solo" },
  { label: "TFL", key: "tfl" },
  { label: "Sacks", key: "sacks" },
  { label: "INTs", key: "ints" },
  { label: "PBU", key: "pbu" },
  { label: "QB Hurries", key: "qb_hurries" },
];
const K_STATS: StatRow[] = [
  { label: "FGM", key: "fgm" },
  { label: "FGA", key: "fga" },
  { label: "FG%", key: "fg_pct", isPercent: true },
  { label: "Long FG", key: "long" },
  { label: "XPM", key: "xpm" },
  { label: "XPA", key: "xpa" },
];
const ALL_STATS: StatRow[] = [
  { label: "Completions", key: "completions" },
  { label: "Attempts", key: "attempts" },
  { label: "Comp %", key: "pct", isPercent: true },
  { label: "Pass Yards", key: "yards" },
  { label: "Pass TDs", key: "tds" },
  { label: "INTs", key: "ints", lowerIsBetter: true },
  { label: "YPA", key: "ypa" },
  { label: "Carries", key: "carries" },
  { label: "Rush Yards", key: "rush_yds" },
  { label: "Rush Avg", key: "rush_avg" },
  { label: "Rush TDs", key: "rush_tds" },
  { label: "Receptions", key: "receptions" },
  { label: "Rec Yards", key: "rec_yds" },
  { label: "Rec Avg", key: "rec_avg" },
  { label: "Rec TDs", key: "rec_tds" },
  { label: "Tackles", key: "tackles" },
  { label: "Solo", key: "solo" },
  { label: "TFL", key: "tfl" },
  { label: "Sacks", key: "sacks" },
  { label: "PBU", key: "pbu" },
  { label: "QB Hurries", key: "qb_hurries" },
  { label: "FGM", key: "fgm" },
  { label: "FGA", key: "fga" },
  { label: "FG%", key: "fg_pct", isPercent: true },
  { label: "XPM", key: "xpm" },
  { label: "XPA", key: "xpa" },
];

function getStatRows(group: PosGroup): StatRow[] {
  switch (group) {
    case "QB": return QB_STATS;
    case "RB": return RB_STATS;
    case "WR_TE": return WR_TE_STATS;
    case "DEF": return DEF_STATS;
    case "K": return K_STATS;
    default: return [];
  }
}

function fmtStat(val: number | null | undefined, row: StatRow): string {
  if (val == null) return "—";
  if (row.isPercent) return `${(val * 100).toFixed(1)}%`;
  if (["ypa", "rush_avg", "rec_avg", "tfl", "sacks"].includes(row.key)) return val.toFixed(1);
  return String(val);
}

// ─── Measurable row config ────────────────────────────────────────────────────
interface MeasurableRow {
  label: string;
  getValue: (p: Prospect) => number | undefined | null;
  format: (p: Prospect) => string;
  lowerIsBetter?: boolean;
}

const MEASURABLE_ROWS: MeasurableRow[] = [
  { label: "Height", getValue: (p) => p.height_in, format: (p) => formatHeight(p.height_in) },
  { label: "Weight", getValue: (p) => p.weight_lbs, format: (p) => (p.weight_lbs ? `${p.weight_lbs} lbs` : "—") },
  { label: "40-Yard Dash", getValue: (p) => p.forty_time, format: (p) => (p.forty_time ? `${formatForty(p.forty_time)}s` : "—"), lowerIsBetter: true },
  { label: "Vertical", getValue: (p) => p.vertical_in, format: (p) => (p.vertical_in ? `${p.vertical_in}"` : "—") },
  { label: "Broad Jump", getValue: (p) => p.broad_jump_in, format: (p) => (p.broad_jump_in ? `${p.broad_jump_in}"` : "—") },
  { label: "3-Cone", getValue: (p) => p.three_cone, format: (p) => (p.three_cone ? `${p.three_cone}s` : "—"), lowerIsBetter: true },
  { label: "Shuttle", getValue: (p) => p.shuttle, format: (p) => (p.shuttle ? `${p.shuttle}s` : "—"), lowerIsBetter: true },
  { label: "Hand Size", getValue: (p) => p.hand_size_raw, format: (p) => formatMeasurement(p.hand_size_raw) },
  { label: "Arm Length", getValue: (p) => p.arm_length_raw, format: (p) => formatMeasurement(p.arm_length_raw) },
  { label: "Wingspan", getValue: (p) => p.wingspan_raw, format: (p) => formatMeasurement(p.wingspan_raw) },
  { label: "RAS Score", getValue: (p) => p.ras_score, format: (p) => formatRAS(p.ras_score) },
];

const TOP_MEASURABLES = MEASURABLE_ROWS.slice(0, 2);
const REST_MEASURABLES = MEASURABLE_ROWS.slice(2);

// ─── Winner computation ───────────────────────────────────────────────────────
function getWinnerIndices(values: (number | null | undefined)[], lowerIsBetter = false): number[] {
  const valid = values.map((v, i) => ({ v, i })).filter((x) => x.v != null) as { v: number; i: number }[];
  if (valid.length < 2) return [];
  const best = lowerIsBetter ? Math.min(...valid.map((x) => x.v)) : Math.max(...valid.map((x) => x.v));
  const winners = valid.filter((x) => x.v === best);
  if (winners.length === valid.length) return [];
  return winners.map((x) => x.i);
}

// ─── Player Cell (data row) ───────────────────────────────────────────────────
function PlayerCell({ value, isWinner, align, flex }: {
  value: string; isWinner: boolean; align: "left" | "right" | "center"; flex?: boolean;
}) {
  const isDash = value === "—";
  const win = isWinner && !isDash;
  return (
    <div
      className="flex items-center py-3 px-2 md:px-4"
      style={{
        flex: 1,
        minWidth: 0,
        justifyContent: align === "right" ? "flex-end" : align === "left" ? "flex-start" : "center",
        background: win ? "rgba(0,200,100,0.12)" : "transparent",
        borderLeft: align === "left" ? "1px solid var(--border)" : undefined,
        borderRight: align === "right" ? "1px solid var(--border)" : undefined,
      }}
    >
      <span style={{
        fontFamily: "var(--font-orbitron, monospace)",
        fontSize: "0.85rem",
        fontWeight: win ? 700 : 500,
        color: win ? "#00c864" : isDash ? "var(--text3)" : "var(--text2)",
        letterSpacing: "0.02em",
      }}>
        {value}
      </span>
    </div>
  );
}

// ─── Slot Header Cell — shows player info OR search input ─────────────────────
function SlotHeaderCell({
  slot,
  player,
  align,
  flex,
  onSelect,
  onClear,
  allProspects,
}: {
  slot: number;
  player: Prospect | null;
  align: "left" | "right" | "center";
  flex?: boolean;
  onSelect: (p: Prospect) => void;
  onClear: () => void;
  allProspects: Prospect[];
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = query.length >= 1
    ? allProspects.filter((p) =>
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.school.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8)
    : [];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setEditing(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (editing && inputRef.current) inputRef.current.focus();
  }, [editing]);

  const posColor = player ? getPosColor(player.position) : "var(--accent)";
  const headshot = player ? headshotData[player.id] : null;
  const logo = player ? getCollegeLogo(player.school) : null;

  const inner = player && !editing ? (
    // ── Filled player card ──
    <div className="flex flex-col items-center gap-1.5 py-3 px-2" style={{ textAlign: "center", width: "100%" }}>
      {/* Headshot */}
      <div className="rounded-lg overflow-hidden flex-shrink-0" style={{
        width: 60, height: 75,
        background: `linear-gradient(135deg, ${posColor}18 0%, var(--bg2) 100%)`,
        border: `2px solid ${posColor}30`,
      }}>
        {headshot ? (
          <img src={headshot} alt={player.name}
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl font-black opacity-20"
            style={{ color: posColor, fontFamily: "var(--font-orbitron, monospace)" }}>
            {player.name[0]}
          </div>
        )}
      </div>

      <div className="font-black text-sm leading-tight" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>
        {player.name}
      </div>
      <PositionBadge position={player.position} size="sm" />
      <div className="flex items-center gap-1 text-xs" style={{ color: "var(--text3)" }}>
        {logo && <img src={logo} alt={player.school} width={12} height={12} style={{ objectFit: "contain" }} />}
        <span className="truncate max-w-[120px]">{player.school}</span>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        <span className="text-xs font-semibold" style={{ color: posColor, fontFamily: "var(--font-orbitron, monospace)" }}>
          #{player.overall_rank}
        </span>
        {player.positional_rank && (
          <>
            <span style={{ color: "var(--text3)", fontSize: 10 }}>·</span>
            <span className="text-xs font-semibold" style={{ color: "var(--text3)", fontFamily: "var(--font-orbitron, monospace)" }}>
              #{player.positional_rank} {player.position}
            </span>
          </>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 mt-1">
        <button
          onClick={(e) => { e.stopPropagation(); setEditing(true); setOpen(true); }}
          className="px-3 py-1 rounded text-[9px] uppercase tracking-wider font-semibold transition-all hover:opacity-90"
          style={{ background: `${posColor}15`, border: `1px solid ${posColor}30`, color: posColor, letterSpacing: "0.08em" }}
        >
          Change
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onClear(); }}
          className="px-3 py-1 rounded text-[9px] uppercase tracking-wider font-semibold transition-all hover:opacity-90"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid var(--border)", color: "var(--text3)", letterSpacing: "0.08em" }}
        >
          Remove
        </button>
      </div>
    </div>
  ) : (
    // ── Empty / searching ──
    <div className="flex flex-col items-center justify-center py-4 px-2 gap-2 w-full">
      <div className="text-[9px] uppercase tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>
        {player ? "Change Player" : `Player ${slot + 1}`}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={query}
        placeholder="Search prospects..."
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        className="w-full rounded px-3 py-2 text-sm outline-none"
        style={{
          background: "var(--bg2)",
          border: "1px solid var(--border)",
          color: "var(--text)",
          fontFamily: "var(--font-barlow, sans-serif)",
        }}
      />
      {editing && player && (
        <button
          onClick={() => { setEditing(false); setQuery(""); setOpen(false); }}
          className="text-[9px] uppercase tracking-wider"
          style={{ color: "var(--text3)" }}
        >
          Cancel
        </button>
      )}
    </div>
  );

  return (
    <div
      ref={containerRef}
      style={{
        flex: 1,
        minWidth: 0,
        display: "flex",
        justifyContent: align === "right" ? "flex-end" : align === "left" ? "flex-start" : "center",
        borderLeft: align === "left" ? "1px solid var(--border)" : undefined,
        borderRight: align === "right" ? "1px solid var(--border)" : undefined,
        position: "relative",
      }}
    >
      <div style={{ width: "100%" }}>{inner}</div>

      {/* Search dropdown */}
      {open && filtered.length > 0 && (
        <div
          className="absolute z-50 rounded-b-lg overflow-hidden"
          style={{
            top: "100%",
            left: align === "left" ? "auto" : 0,
            right: align === "left" ? 0 : "auto",
            minWidth: 220,
            background: "var(--panel)",
            border: "1px solid var(--border)",
            borderTop: "none",
            maxHeight: 280,
            overflowY: "auto",
            boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
          }}
        >
          {filtered.map((p) => {
            const pc = getPosColor(p.position);
            const lg = getCollegeLogo(p.school);
            return (
              <button
                key={p.id}
                className="w-full flex items-center gap-2 px-3 py-2 text-left transition-colors"
                style={{ borderBottom: "1px solid var(--border)" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--bg2)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = ""; }}
                onClick={() => { onSelect(p); setQuery(""); setOpen(false); setEditing(false); }}
              >
                <span className="text-[9px] font-bold rounded px-1.5 py-0.5 flex-shrink-0"
                  style={{ color: pc, background: `${pc}18`, border: `1px solid ${pc}35`, fontFamily: "var(--font-orbitron, monospace)" }}>
                  {p.position}
                </span>
                <span className="text-sm font-medium flex-1 truncate" style={{ color: "var(--text)" }}>{p.name}</span>
                <span className="flex items-center gap-1 flex-shrink-0" style={{ color: "var(--text3)" }}>
                  {lg && <img src={lg} alt={p.school} width={12} height={12} style={{ objectFit: "contain" }} />}
                  <span className="text-xs truncate max-w-[80px]">{p.school}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Unified comparison panel ─────────────────────────────────────────────────
function ComparePanel({
  slots,
  onSelect,
  onClear,
  onAdd,
  allProspects,
}: {
  slots: (Prospect | null)[];
  onSelect: (idx: number, p: Prospect) => void;
  onClear: (idx: number) => void;
  onAdd: () => void;
  allProspects: Prospect[];
}) {
  const filledPlayers = slots.filter((p): p is Prospect => p !== null);
  const is2 = slots.length === 2;
  const sharedGroup = getSharedGroup(filledPlayers);
  const allSkill = filledPlayers.length >= 2 && filledPlayers.every((p) => ["WR", "RB", "TE"].includes(p.position));
  const statRows = sharedGroup ? getStatRows(sharedGroup) : allSkill ? ALL_STATS : [];

  const statLabel =
    sharedGroup === "WR_TE" ? "Receiving Stats" :
    sharedGroup === "DEF" ? "Defensive Stats" :
    sharedGroup ? `${sharedGroup} Stats` : "Stats";

  // For each data row, render cells
  function renderDataRow(
    label: string,
    values: string[],
    winnerIndices: number[],
    rowIdx: number,
    isLast: boolean,
    isNoWinner?: boolean,
  ) {
    return (
      <div
        key={label}
        className="flex items-stretch"
        style={{
          borderBottom: isLast ? undefined : "1px solid var(--border)",
          background: rowIdx % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)",
        }}
      >
        {is2 ? (
          <>
            <PlayerCell value={values[0]} isWinner={!isNoWinner && winnerIndices.includes(0)} posColor={getPosColor(slots[0]?.position || "QB")} align="right" />
            <div className="flex items-center justify-center text-center py-3 px-1" style={{ minWidth: 70, maxWidth: 100 }}>
              <span className="text-[9px] uppercase font-bold tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.1em" }}>{label}</span>
            </div>
            <PlayerCell value={values[1]} isWinner={!isNoWinner && winnerIndices.includes(1)} posColor={getPosColor(slots[1]?.position || "QB")} align="left" />
          </>
        ) : (
          <>
            <div className="flex items-center py-3 px-2" style={{ minWidth: 80, position: "sticky", left: 0, background: "inherit", zIndex: 2 }}>
              <span className="text-[9px] uppercase font-bold tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.1em" }}>{label}</span>
            </div>
            {filledPlayers.map((p, idx) => (
              <PlayerCell key={p.id} value={values[idx]} isWinner={!isNoWinner && winnerIndices.includes(idx)} posColor={getPosColor(p.position)} align="center" flex />
            ))}
          </>
        )}
      </div>
    );
  }

  // Section header label inside the panel
  function SectionLabel({ text }: { text: string }) {
    return (
      <div
        className="px-3 py-2.5 border-b"
        style={{ borderColor: "var(--border)", background: "var(--bg2)", position: !is2 ? "sticky" : undefined, left: !is2 ? 0 : undefined, zIndex: !is2 ? 2 : undefined, width: !is2 ? "100%" : undefined }}
      >
        <span className="text-[9px] uppercase font-bold tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.15em", fontFamily: "var(--font-orbitron, monospace)" }}>
          {text}
        </span>
      </div>
    );
  }

  // For 3+ players, wrap in horizontal scroll so it doesn't crush on mobile
  const minPanelWidth = !is2 ? `${80 + slots.length * 120}px` : undefined;

  return (
    <div
      className={is2 ? "rounded-xl" : "md:rounded-xl"}
      style={{ border: "1px solid var(--border)", background: "var(--panel)", overflowX: !is2 ? "auto" : "visible", overflowY: "visible" }}
    >
      <div style={{ minWidth: minPanelWidth }}>
      {/* ── Header: player slot selectors ── */}
      <div
        className="flex items-stretch border-b"
        style={{ borderColor: "var(--border)", borderRadius: "12px 12px 0 0", overflow: "visible", position: "relative", zIndex: 10 }}
      >
        {is2 ? (
          <>
            <SlotHeaderCell slot={0} player={slots[0]} align="right" onSelect={(p) => onSelect(0, p)} onClear={() => onClear(0)} allProspects={allProspects} />
            {/* Center: vs or add button */}
            <div className="flex flex-col items-center justify-center gap-2 py-4" style={{ minWidth: 56, maxWidth: 80 }}>
              {filledPlayers.length >= 2 && (
                <span className="text-[9px] uppercase tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.15em" }}>vs</span>
              )}
              {slots.length < 5 && (
                <button
                  onClick={onAdd}
                  className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded transition-opacity hover:opacity-80"
                  style={{ background: "var(--bg2)", border: "1px dashed var(--border)", color: "var(--text3)" }}
                  title="Add player"
                >
                  <span className="text-base font-light leading-none">+</span>
                  <span className="text-[8px] uppercase tracking-widest" style={{ letterSpacing: "0.1em" }}>Add</span>
                </button>
              )}
            </div>
            <SlotHeaderCell slot={1} player={slots[1]} align="left" onSelect={(p) => onSelect(1, p)} onClear={() => onClear(1)} allProspects={allProspects} />
          </>
        ) : (
          <>
            <div style={{ minWidth: 80, flexShrink: 0 }} />
            {slots.map((player, idx) => (
              <SlotHeaderCell key={idx} slot={idx} player={player} align="center" flex onSelect={(p) => onSelect(idx, p)} onClear={() => onClear(idx)} allProspects={allProspects} />
            ))}
            {/* Add button */}
            {slots.length < 5 && (
              <div className="flex items-center px-3">
                <button
                  onClick={onAdd}
                  className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded transition-opacity hover:opacity-80"
                  style={{ background: "var(--bg2)", border: "1px dashed var(--border)", color: "var(--text3)" }}
                  title="Add player"
                >
                  <span className="text-base font-light leading-none">+</span>
                  <span className="text-[8px] uppercase tracking-widest" style={{ letterSpacing: "0.1em" }}>Add</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Data rows (only shown when ≥2 filled) ── */}
      {filledPlayers.length >= 2 ? (
        <>
          {/* Height & Weight */}
          <div>
            {TOP_MEASURABLES.map((row, rowIdx) => {
              const values = (is2 ? slots : filledPlayers).map((p) => p ? row.format(p) : "—");
              return renderDataRow(row.label, values, [], rowIdx, rowIdx === TOP_MEASURABLES.length - 1, true);
            })}
          </div>

          {/* Stats */}
          {statRows.length > 0 && (() => {
            const filtered = statRows.filter((row) =>
              filledPlayers.some((p) => {
                const entry = statsData[p.id];
                const year = entry?.mostRecentYear;
                if (!year || !entry?.statsByYear) return false;
                return (entry.statsByYear[String(year)]?.[row.key] as number | null | undefined) != null;
              })
            );
            if (filtered.length === 0) return null;
            return (
              <div>
                <SectionLabel text={statLabel} />
                {filtered.map((row, rowIdx) => {
                  const rawValues = (is2 ? slots : filledPlayers).map((p) => {
                    if (!p) return null;
                    const entry = statsData[p.id];
                    const year = entry?.mostRecentYear;
                    if (!year || !entry?.statsByYear) return null;
                    return (entry.statsByYear[String(year)]?.[row.key] as number | null | undefined) ?? null;
                  });
                  const winners = getWinnerIndices(rawValues, row.lowerIsBetter);
                  const strValues = rawValues.map((v) => fmtStat(v, row));
                  return renderDataRow(row.label, strValues, winners, rowIdx, rowIdx === filtered.length - 1);
                })}
              </div>
            );
          })()}

          {/* Combine Measurables */}
          {(() => {
            const filteredMeas = REST_MEASURABLES.filter((row) => filledPlayers.some((p) => row.getValue(p) != null));
            if (filteredMeas.length === 0) return null;
            return (
              <div>
                <SectionLabel text="Combine Measurables" />
                {filteredMeas.map((row, rowIdx) => {
                  const values = (is2 ? slots : filledPlayers).map((p) => p ? row.format(p) : "—");
                  const numericVals = (is2 ? slots : filledPlayers).map((p) => p ? row.getValue(p) : null);
                  const winners = getWinnerIndices(numericVals, row.lowerIsBetter);
                  return renderDataRow(row.label, values, winners, rowIdx, rowIdx === filteredMeas.length - 1);
                })}
              </div>
            );
          })()}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="text-4xl mb-3 opacity-10" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>◈</div>
          <p className="text-xs uppercase tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>
            Select at least 2 players above to compare
          </p>
        </div>
      )}
      </div>
    </div>
  );
}

// ─── Main content (uses useSearchParams) ─────────────────────────────────────
function ComparePage() {
  const searchParams = useSearchParams();
  const allProspects = SEED_PROSPECTS;
  const [slots, setSlots] = useState<(Prospect | null)[]>([null, null]);

  useEffect(() => {
    const idsParam = searchParams.get("ids");
    if (!idsParam) return;
    const ids = idsParam.split(",").map((s) => s.trim()).filter(Boolean);
    const loaded = ids.map((id) => allProspects.find((p) => p.id === id) ?? null).slice(0, 5);
    while (loaded.length < 2) loaded.push(null);
    setSlots(loaded);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateSlot(idx: number, player: Prospect) {
    setSlots((prev) => { const next = [...prev]; next[idx] = player; return next; });
  }
  function clearSlot(idx: number) {
    setSlots((prev) => { const next = [...prev]; next[idx] = null; return next; });
  }
  function addSlot() {
    if (slots.length < 5) setSlots((prev) => [...prev, null]);
  }

  return (
    <div className="min-h-screen pb-20" style={{ fontFamily: "var(--font-barlow, sans-serif)", background: "var(--bg)" }}>
      {/* Top bar */}
      <div
        className="flex items-center justify-between px-4 py-3 md:px-6 md:py-4 border-b sticky top-0 z-30"
        style={{ borderColor: "var(--border)", background: "var(--bg)", backdropFilter: "blur(10px)" }}
      >
        <Link href="/" className="text-xs uppercase tracking-widest hover:opacity-80 transition-opacity flex items-center gap-1.5"
          style={{ color: "var(--text3)", letterSpacing: "0.1em" }}>
          ← Big Board
        </Link>
        <h1 className="text-lg font-black tracking-tight"
          style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)", letterSpacing: "-0.01em" }}>
          Prospect Comparison
        </h1>
        <div style={{ width: 100 }} />
      </div>

      {/* Single unified panel */}
      <div className={slots.length > 2 ? "py-4 md:py-6" : "px-3 md:px-6 py-4 md:py-6"}>
        <ComparePanel
          slots={slots}
          onSelect={updateSlot}
          onClear={clearSlot}
          onAdd={addSlot}
          allProspects={allProspects}
        />
      </div>
    </div>
  );
}

// ─── Page export (Suspense boundary for useSearchParams) ──────────────────────
export default function ComparePageWrapper() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)", color: "var(--text3)" }}>
        <span className="text-xs uppercase tracking-widest">Loading...</span>
      </div>
    }>
      <ComparePage />
    </Suspense>
  );
}
