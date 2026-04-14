"use client";

import { useState, useMemo } from "react";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { Position, POSITIONS, RoundProjection } from "@/types";
import { getPositionColor, formatHeight, formatForty, formatRAS, formatMeasurement } from "@/lib/utils";
import Link from "next/link";
import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ScatterChart, Scatter,
} from "recharts";

// ─── Position accent colors ───────────────────────────────────────────────────
function getPosAccent(pos: string): string {
  const map: Record<string, string> = {
    QB: "#ff6b35", RB: "#ff69b4", WR: "#00e5ff", TE: "#ffd700",
    OT: "#a855f7", IOL: "#a855f7", EDGE: "#ff3d57", DL: "#ff8c00",
    LB: "#ffa500", CB: "#7fff00", S: "#00c882", K: "#8fa3bf", P: "#8fa3bf", LS: "#6b7f9a",
  };
  return map[pos] || "#00e5ff";
}

const ROUND_ORDER: RoundProjection[] = ["R1", "R2", "R3", "R4-7", "UDFA"];

const MODULE_TABS = [
  { id: 1, label: "Class Summary" },
  { id: 2, label: "Position Scarcity" },
  { id: 4, label: "Athletic Freaks" },
  { id: 5, label: "Combine Leaders" },
] as const;
type ModuleId = 1 | 2 | 4 | 5;

// ─── Shared stat card ─────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="rounded-lg p-4" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
      <div className="text-[9px] uppercase tracking-widest mb-1" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>{label}</div>
      <div className="text-2xl font-black" style={{ color: color || "var(--accent)", fontFamily: "var(--font-orbitron, monospace)" }}>{value}</div>
      {sub && <div className="text-[10px] mt-1" style={{ color: "var(--text3)" }}>{sub}</div>}
    </div>
  );
}

function SectionLabel({ text, color }: { text: string; color?: string }) {
  return (
    <div className="text-[10px] uppercase tracking-widest font-semibold mb-4" style={{ color: color || "var(--text3)", letterSpacing: "0.15em", fontFamily: "var(--font-orbitron, monospace)" }}>
      {text}
    </div>
  );
}

// ─── MODULE 1: Class Strength Summary ────────────────────────────────────────
const SPECIAL_TEAMERS = ["K", "P", "LS"] as const;
const isSkillPosition = (pos: string) => !SPECIAL_TEAMERS.includes(pos as typeof SPECIAL_TEAMERS[number]);

function ClassSummary() {
  const prospects = SEED_PROSPECTS;

  const avgGrade = Math.round(prospects.reduce((s, p) => s + p.composite_grade, 0) / prospects.length);
  const r1Count = prospects.filter(p => p.round_projection === "R1").length;
  const eliteAthletes = prospects.filter(p => isSkillPosition(p.position) && (p.ras_score || 0) >= 9.0).length;
  const rasPool = prospects.filter(p => isSkillPosition(p.position) && p.ras_score);
  const avgRAS = (rasPool.reduce((s, p) => s + (p.ras_score || 0), 0) / rasPool.length).toFixed(2);

  // Top 5 per position
  const byPosition = useMemo(() => {
    const grouped: Record<string, typeof prospects> = {};
    prospects.forEach(p => {
      if (!grouped[p.position]) grouped[p.position] = [];
      grouped[p.position].push(p);
    });
    return grouped;
  }, []);

  const posOrder: Position[] = ["QB", "RB", "WR", "TE", "OT", "IOL", "EDGE", "DL", "LB", "CB", "S", "K", "P"];

  return (
    <div className="space-y-8">
      {/* Stat cards */}
      <div>
        <SectionLabel text="2026 Draft Class at a Glance" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <StatCard label="Total Prospects" value={prospects.length} sub="in database" />
          <StatCard label="Avg Grade" value={avgGrade} sub="out of 100" color="var(--gold)" />
          <StatCard label="1st Round Talent" value={r1Count} sub="projected R1 picks" color="#ff6b35" />
          <StatCard label="Elite Athletes" value={eliteAthletes} sub="RAS ≥ 9.0" color="var(--accent3)" />
          <StatCard label="Avg RAS" value={avgRAS} sub="across combine participants" color="var(--accent)" />
        </div>
      </div>

      {/* Position depth — top 5 per position */}
      <div>
        <SectionLabel text="Top 5 by Position" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {posOrder.map(pos => {
            const group = (byPosition[pos] || []).slice(0, 5);
            if (group.length === 0) return null;
            const color = getPosAccent(pos);
            return (
              <div key={pos} className="rounded-lg overflow-hidden" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
                <div className="px-4 py-2.5 border-b flex items-center justify-between" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
                  <span className="text-[10px] uppercase font-bold tracking-widest" style={{ color, letterSpacing: "0.12em" }}>{pos}</span>
                  <span className="text-[9px]" style={{ color: "var(--text3)" }}>{byPosition[pos]?.length || 0} total</span>
                </div>
                {group.map((p, i) => (
                  <Link key={p.id} href={`/players/${p.slug || p.id}`}
                    className="flex items-center gap-3 px-4 py-2 border-b transition-colors hover:opacity-80"
                    style={{ borderColor: "var(--border)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)" }}>
                    <span className="text-[10px] font-bold w-4 flex-shrink-0" style={{ color: i === 0 ? color : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                      {i + 1}
                    </span>
                    <span className="text-xs font-semibold flex-1 truncate" style={{ color: "var(--text)" }}>{p.name}</span>
                    <span className="text-[10px] font-bold flex-shrink-0" style={{ color, fontFamily: "var(--font-space-mono, monospace)" }}>{p.composite_grade}</span>
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── MODULE 2: Position Scarcity ─────────────────────────────────────────────
function PositionScarcity() {
  const [sortBy, setSortBy] = useState<"count" | "avgGrade" | "r1">("r1");

  const data = useMemo(() => {
    const grouped: Record<string, { grades: number[]; rounds: Record<string, number> }> = {};
    SEED_PROSPECTS.forEach(p => {
      if (!grouped[p.position]) grouped[p.position] = { grades: [], rounds: {} };
      grouped[p.position].grades.push(p.composite_grade);
      const r = p.round_projection || "UDFA";
      grouped[p.position].rounds[r] = (grouped[p.position].rounds[r] || 0) + 1;
    });
    return Object.entries(grouped).map(([pos, d]) => ({
      pos,
      count: d.grades.length,
      avgGrade: Math.round(d.grades.reduce((a, b) => a + b, 0) / d.grades.length),
      r1: d.rounds["R1"] || 0,
      r2: d.rounds["R2"] || 0,
      r3: d.rounds["R3"] || 0,
      r47: d.rounds["R4-7"] || 0,
      udfa: d.rounds["UDFA"] || 0,
      color: getPosAccent(pos),
    })).sort((a, b) => b[sortBy] - a[sortBy]);
  }, [sortBy]);

  const barData = data.map(d => ({
    pos: d.pos,
    R1: d.r1,
    R2: d.r2,
    R3: d.r3,
    "R4-7": d.r47,
    UDFA: d.udfa,
    color: d.color,
  }));

  const roundColors: Record<string, string> = {
    R1: "#ffd700", R2: "#00e5ff", R3: "#7fff00", "R4-7": "#ff9d00", UDFA: "#6b7f9a",
  };

  return (
    <div className="space-y-8">
      {/* Explainer */}
      <div className="rounded-lg px-5 py-4" style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.12)" }}>
        <p className="text-[11px] leading-relaxed" style={{ color: "var(--text2)" }}>
          <span className="font-bold" style={{ color: "var(--accent)" }}>How to read this chart — </span>
          Each bar represents a position group. The bar is split into color-coded segments showing how many prospects at that position are projected in each round:{" "}
          <span style={{ color: "#ffd700" }}>gold = R1</span>,{" "}
          <span style={{ color: "#00e5ff" }}>cyan = R2</span>,{" "}
          <span style={{ color: "#7fff00" }}>green = R3</span>,{" "}
          <span style={{ color: "#ff9d00" }}>orange = R4–7</span>,{" "}
          <span style={{ color: "#6b7f9a" }}>gray = UDFA</span>.{" "}
          A tall bar with heavy gold at the top means that position has elite, high-round talent. A bar dominated by gray and orange means the position is thin — later-round or undrafted depth only. Use the sort buttons to surface which positions have the most R1 picks, the deepest overall depth, or the highest average grade.
        </p>
      </div>

      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <SectionLabel text="Position Depth by Round Projection" />
          <div className="flex gap-2">
            {(["r1", "count", "avgGrade"] as const).map(s => (
              <button key={s} onClick={() => setSortBy(s)}
                className="px-3 py-1 rounded text-[9px] uppercase tracking-wider font-semibold transition-all"
                style={{
                  background: sortBy === s ? "rgba(0,229,255,0.12)" : "transparent",
                  border: sortBy === s ? "1px solid rgba(0,229,255,0.3)" : "1px solid var(--border)",
                  color: sortBy === s ? "var(--accent)" : "var(--text3)",
                  letterSpacing: "0.08em",
                }}>
                {s === "r1" ? "R1 Picks" : s === "count" ? "Depth" : "Avg Grade"}
              </button>
            ))}
          </div>
        </div>

        {/* Stacked bar chart */}
        <div className="rounded-lg p-6" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={barData} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="pos" tick={{ fill: "#8fa3bf", fontSize: 11 }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
              <YAxis tick={{ fill: "#8fa3bf", fontSize: 11 }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
              <Tooltip contentStyle={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 12 }} />
              {["R1", "R2", "R3", "R4-7", "UDFA"].map(r => (
                <Bar key={r} dataKey={r} stackId="a" fill={roundColors[r]} radius={r === "UDFA" ? [3, 3, 0, 0] : [0, 0, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
          {/* Legend */}
          <div className="flex gap-4 mt-3 justify-center">
            {Object.entries(roundColors).map(([r, c]) => (
              <div key={r} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ background: c }} />
                <span className="text-[10px]" style={{ color: "var(--text3)" }}>{r}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Depth table */}
      <div>
        <SectionLabel text="Position Depth Table" />
        <div className="rounded-lg overflow-hidden overflow-x-auto" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg2)" }}>
                {["Position", "Total", "Avg Grade", "R1", "R2", "R3", "R4-7", "UDFA"].map(h => (
                  <th key={h} style={{ padding: "8px 16px", textAlign: h === "Position" ? "left" : "center", fontSize: 10, fontWeight: 600, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={d.pos} style={{ borderBottom: "1px solid var(--border)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)" }}>
                  <td style={{ padding: "9px 16px" }}>
                    <span className="text-xs font-bold" style={{ color: d.color, fontFamily: "var(--font-orbitron, monospace)" }}>{d.pos}</span>
                  </td>
                  <td style={{ padding: "9px 16px", textAlign: "center", fontSize: 12, color: "var(--text)", fontFamily: "var(--font-space-mono, monospace)" }}>{d.count}</td>
                  <td style={{ padding: "9px 16px", textAlign: "center", fontSize: 12, color: "var(--gold)", fontFamily: "var(--font-space-mono, monospace)", fontWeight: 600 }}>{d.avgGrade}</td>
                  {[d.r1, d.r2, d.r3, d.r47, d.udfa].map((v, vi) => (
                    <td key={vi} style={{ padding: "9px 16px", textAlign: "center", fontSize: 12, color: v > 0 ? "var(--text2)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>{v || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── MODULE 3: Value vs. Draft Capital ───────────────────────────────────────
function ValueVsProjection() {
  const [posFilter, setPosFilter] = useState<Position | "ALL">("ALL");

  const scatterData = useMemo(() => {
    const roundVal: Record<string, number> = { R1: 5, R2: 4, R3: 3, "R4-7": 2, UDFA: 1 };
    return SEED_PROSPECTS
      .filter(p => p.round_projection && (posFilter === "ALL" || p.position === posFilter))
      .map(p => ({
        x: roundVal[p.round_projection!] + (Math.random() * 0.6 - 0.3),
        y: p.composite_grade,
        name: p.name,
        pos: p.position,
        proj: p.round_projection,
        rank: p.overall_rank,
        color: getPosAccent(p.position),
      }));
  }, [posFilter]);

  // Over/undervalued: high grade in late round = value pick; low grade in early round = reach
  const valuePicksR1 = SEED_PROSPECTS.filter(p => p.round_projection === "R1" && p.composite_grade >= 90)
    .sort((a, b) => b.composite_grade - a.composite_grade).slice(0, 5);
  const sleepers = SEED_PROSPECTS.filter(p => (p.round_projection === "R3" || p.round_projection === "R4-7") && p.composite_grade >= 82)
    .sort((a, b) => b.composite_grade - a.composite_grade).slice(0, 5);

  const CustomDot = (props: { cx?: number; cy?: number; payload?: { color: string; name: string } }) => {
    const { cx, cy, payload } = props;
    if (!cx || !cy || !payload) return null;
    return <circle cx={cx} cy={cy} r={4} fill={payload.color} fillOpacity={0.75} stroke="none" />;
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center justify-between mb-4">
          <SectionLabel text="Grade vs. Round Projection" />
          <select value={posFilter} onChange={e => setPosFilter(e.target.value as Position | "ALL")}
            className="px-3 py-1.5 rounded text-xs outline-none"
            style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)" }}>
            <option value="ALL">All Positions</option>
            {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="rounded-lg p-6" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
          <div className="text-[10px] uppercase tracking-widest mb-3" style={{ color: "var(--text3)", letterSpacing: "0.1em" }}>
            Higher grade in a later round = value pick · Lower grade in R1 = potential reach
          </div>
          <ResponsiveContainer width="100%" height={380}>
            <ScatterChart margin={{ top: 10, right: 30, bottom: 20, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="x" type="number" domain={[0.5, 5.5]}
                ticks={[1, 2, 3, 4, 5]}
                tickFormatter={v => ["", "UDFA", "R4-7", "R3", "R2", "R1"][Math.round(v)] || ""}
                tick={{ fill: "#8fa3bf", fontSize: 11 }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
              <YAxis dataKey="y" domain={[45, 102]} tick={{ fill: "#8fa3bf", fontSize: 11 }} axisLine={{ stroke: "var(--border)" }} tickLine={false} label={{ value: "Grade", angle: -90, position: "insideLeft", fill: "#8fa3bf", fontSize: 10 }} />
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="px-3 py-2 rounded text-xs" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
                    <div className="font-bold mb-1" style={{ color: d.color }}>{d.name}</div>
                    <div style={{ color: "var(--text2)" }}>{d.pos} · #{d.rank}</div>
                    <div style={{ color: "var(--text2)" }}>Grade: {d.y.toFixed(0)} · Proj: {d.proj}</div>
                  </div>
                );
              }} />
              <Scatter data={scatterData} shape={<CustomDot />} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Value picks & sleepers */}
      <div className="grid grid-cols-2 gap-6">
        <div>
          <SectionLabel text="Top R1 Talent" color="#ffd700" />
          <div className="rounded-lg overflow-hidden" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
            {valuePicksR1.map((p, i) => (
              <Link key={p.id} href={`/players/${p.slug || p.id}`}
                className="flex items-center gap-3 px-4 py-3 border-b transition-colors hover:opacity-80"
                style={{ borderColor: "var(--border)" }}>
                <span className="text-[10px] font-bold w-4" style={{ color: "var(--gold)", fontFamily: "var(--font-space-mono, monospace)" }}>{i + 1}</span>
                <span className="text-xs font-bold flex-shrink-0 px-1.5 py-0.5 rounded" style={{ color: getPosAccent(p.position), background: `${getPosAccent(p.position)}18`, border: `1px solid ${getPosAccent(p.position)}30`, fontFamily: "var(--font-orbitron, monospace)", fontSize: 9 }}>{p.position}</span>
                <span className="text-xs font-semibold flex-1 truncate" style={{ color: "var(--text)" }}>{p.name}</span>
                <span className="text-xs font-bold" style={{ color: "var(--gold)", fontFamily: "var(--font-space-mono, monospace)" }}>{p.composite_grade}</span>
              </Link>
            ))}
          </div>
        </div>
        <div>
          <SectionLabel text="Day 3 Value Picks" color="#7fff00" />
          <div className="rounded-lg overflow-hidden" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
            {sleepers.map((p, i) => (
              <Link key={p.id} href={`/players/${p.slug || p.id}`}
                className="flex items-center gap-3 px-4 py-3 border-b transition-colors hover:opacity-80"
                style={{ borderColor: "var(--border)" }}>
                <span className="text-[10px] font-bold w-4" style={{ color: "var(--accent3)", fontFamily: "var(--font-space-mono, monospace)" }}>{i + 1}</span>
                <span className="text-xs font-bold flex-shrink-0 px-1.5 py-0.5 rounded" style={{ color: getPosAccent(p.position), background: `${getPosAccent(p.position)}18`, border: `1px solid ${getPosAccent(p.position)}30`, fontFamily: "var(--font-orbitron, monospace)", fontSize: 9 }}>{p.position}</span>
                <span className="text-xs font-semibold flex-1 truncate" style={{ color: "var(--text)" }}>{p.name}</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ color: "var(--accent3)", background: "rgba(127,255,0,0.1)", border: "1px solid rgba(127,255,0,0.25)" }}>{p.round_projection}</span>
                <span className="text-xs font-bold ml-1" style={{ color: "var(--accent3)", fontFamily: "var(--font-space-mono, monospace)" }}>{p.composite_grade}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MODULE 4: Athletic Freaks by Position ────────────────────────────────────
function AthleticFreaks() {
  const [posFilter, setPosFilter] = useState<Position | "ALL">("ALL");
  const [rasMin, setRasMin] = useState(8.0);

  const filtered = useMemo(() =>
    SEED_PROSPECTS
      .filter(p => isSkillPosition(p.position) && (p.ras_score || 0) >= rasMin && (posFilter === "ALL" || p.position === posFilter))
      .sort((a, b) => (b.ras_score || 0) - (a.ras_score || 0)),
    [posFilter, rasMin]
  );

  const barData = useMemo(() => {
    const grouped: Record<string, number[]> = {};
    SEED_PROSPECTS.filter(p => p.ras_score && isSkillPosition(p.position)).forEach(p => {
      if (!grouped[p.position]) grouped[p.position] = [];
      grouped[p.position].push(p.ras_score!);
    });
    return Object.entries(grouped).map(([pos, scores]) => ({
      pos,
      avg: parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)),
      max: parseFloat(Math.max(...scores).toFixed(2)),
      color: getPosAccent(pos),
    })).sort((a, b) => b.avg - a.avg);
  }, []);

  return (
    <div className="space-y-8">
      {/* RAS by position bar */}
      <div>
        <SectionLabel text="Average RAS by Position" />
        <div className="rounded-lg p-6" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="pos" tick={{ fill: "#8fa3bf", fontSize: 11 }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
              <YAxis domain={[4, 10]} tick={{ fill: "#8fa3bf", fontSize: 11 }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
              <Tooltip contentStyle={{ background: "var(--panel)", border: "1px solid var(--border)", fontSize: 12 }}
                formatter={(val: number, name: string) => [val.toFixed(2), name === "avg" ? "Avg RAS" : "Peak RAS"]} />
              <Bar dataKey="avg" name="avg" radius={[3, 3, 0, 0]}>
                {barData.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={0.8} />)}
              </Bar>
              <Bar dataKey="max" name="max" radius={[3, 3, 0, 0]}>
                {barData.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={0.25} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filter + leaderboard */}
      <div>
        <div className="flex items-center gap-4 mb-4">
          <SectionLabel text={`Athletic Leaderboard (${filtered.length} prospects)`} />
          <div className="flex gap-2 ml-auto items-center">
            <span className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>RAS Min:</span>
            {[7.0, 8.0, 9.0, 9.5].map(v => (
              <button key={v} onClick={() => setRasMin(v)}
                className="px-2.5 py-1 rounded text-[9px] font-bold uppercase tracking-wider transition-all"
                style={{
                  background: rasMin === v ? "rgba(0,229,255,0.12)" : "transparent",
                  border: rasMin === v ? "1px solid rgba(0,229,255,0.3)" : "1px solid var(--border)",
                  color: rasMin === v ? "var(--accent)" : "var(--text3)",
                }}>
                {v.toFixed(1)}+
              </button>
            ))}
            <select value={posFilter} onChange={e => setPosFilter(e.target.value as Position | "ALL")}
              className="px-3 py-1.5 rounded text-xs outline-none ml-2"
              style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)" }}>
              <option value="ALL">All Positions</option>
              {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div className="rounded-lg overflow-hidden overflow-x-auto" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg2)" }}>
                {["Rk", "Prospect", "Pos", "School", "RAS", "40-yd", "Vertical", "Broad Jump", "Grade"].map(h => (
                  <th key={h} style={{ padding: "8px 14px", textAlign: h === "Prospect" || h === "School" ? "left" : "center", fontSize: 10, fontWeight: 600, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => {
                const color = getPosAccent(p.position);
                return (
                  <tr key={p.id} style={{ borderBottom: "1px solid var(--border)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)" }}>
                    <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>{i + 1}</td>
                    <td style={{ padding: "9px 14px" }}>
                      <Link href={`/players/${p.slug || p.id}`} className="text-xs font-semibold hover:opacity-80" style={{ color: "var(--text)" }}>{p.name}</Link>
                    </td>
                    <td style={{ padding: "9px 14px", textAlign: "center" }}>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ color, background: `${color}18`, border: `1px solid ${color}30`, fontFamily: "var(--font-orbitron, monospace)" }}>{p.position}</span>
                    </td>
                    <td style={{ padding: "9px 14px", fontSize: 11, color: "var(--text3)" }}>{p.school}</td>
                    <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 12, fontWeight: 700, color: "var(--accent)", fontFamily: "var(--font-space-mono, monospace)" }}>{formatRAS(p.ras_score)}</td>
                    <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 11, color: "var(--text2)", fontFamily: "var(--font-space-mono, monospace)" }}>{p.forty_time ? `${formatForty(p.forty_time)}s` : "—"}</td>
                    <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 11, color: "var(--text2)", fontFamily: "var(--font-space-mono, monospace)" }}>{p.vertical_in ? `${p.vertical_in}"` : "—"}</td>
                    <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 11, color: "var(--text2)", fontFamily: "var(--font-space-mono, monospace)" }}>{p.broad_jump_in ? `${p.broad_jump_in}"` : "—"}</td>
                    <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 12, fontWeight: 600, color: "var(--gold)", fontFamily: "var(--font-space-mono, monospace)" }}>{p.composite_grade}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={9} style={{ padding: "32px", textAlign: "center", color: "var(--text3)", fontSize: 12 }}>No prospects match the current filters</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── MODULE 5: Combine Performance Leaders ────────────────────────────────────
function CombineLeaders() {
  type CombineMetric = "forty_time" | "vertical_in" | "broad_jump_in" | "three_cone" | "shuttle" | "hand_size_raw" | "arm_length_raw" | "ras_score";

  const METRICS: { key: CombineMetric; label: string; unit: string; lowerIsBetter?: boolean; noChart?: boolean; format?: (v: number) => string }[] = [
    { key: "forty_time", label: "40-Yard Dash", unit: "s", lowerIsBetter: true, format: v => `${formatForty(v)}s` },
    { key: "vertical_in", label: "Vertical Jump", unit: '"', format: v => `${v}"` },
    { key: "broad_jump_in", label: "Broad Jump", unit: '"', format: v => `${v}"` },
    { key: "three_cone", label: "3-Cone Drill", unit: "s", lowerIsBetter: true, format: v => `${v.toFixed(2)}s` },
    { key: "shuttle", label: "Shuttle", unit: "s", lowerIsBetter: true, format: v => `${v.toFixed(2)}s` },
    { key: "hand_size_raw", label: "Hand Size", unit: '"', format: v => formatMeasurement(v) },
    { key: "arm_length_raw", label: "Arm Length", unit: '"', format: v => formatMeasurement(v) },
    { key: "ras_score", label: "RAS Score", unit: "", noChart: true, format: v => formatRAS(v) },
  ];

  const [activeMetric, setActiveMetric] = useState<CombineMetric>("forty_time");
  const [posFilter, setPosFilter] = useState<Position | "ALL">("ALL");

  const metric = METRICS.find(m => m.key === activeMetric)!;

  const leaders = useMemo(() => {
    const prospects = SEED_PROSPECTS
      .filter(p => isSkillPosition(p.position) && p[activeMetric] != null && (posFilter === "ALL" || p.position === posFilter))
      .sort((a, b) => {
        const av = a[activeMetric] as number;
        const bv = b[activeMetric] as number;
        return metric.lowerIsBetter ? av - bv : bv - av;
      })
      .slice(0, 25);
    return prospects;
  }, [activeMetric, posFilter, metric]);

  const barData = leaders.slice(0, 15).map(p => ({
    name: p.name.split(" ").at(-1),
    value: p[activeMetric] as number,
    pos: p.position,
    color: getPosAccent(p.position),
  }));

  const barValues = barData.map(d => d.value).filter(v => v != null);
  const barMin = barValues.length ? Math.min(...barValues) : 0;
  const barMax = barValues.length ? Math.max(...barValues) : 100;
  const barRange = barMax - barMin;
  const barDomain: [number, number] = [
    Math.max(0, parseFloat((barMin - barRange * 0.15).toFixed(1))),
    parseFloat((barMax + barRange * 0.05).toFixed(1)),
  ];

  return (
    <div className="space-y-8">
      {/* Metric selector */}
      <div className="flex flex-wrap gap-2">
        {METRICS.map(m => (
          <button key={m.key} onClick={() => setActiveMetric(m.key)}
            className="px-3 py-1.5 rounded text-[10px] uppercase tracking-wider font-semibold transition-all"
            style={{
              background: activeMetric === m.key ? "rgba(0,229,255,0.12)" : "transparent",
              border: activeMetric === m.key ? "1px solid rgba(0,229,255,0.3)" : "1px solid var(--border)",
              color: activeMetric === m.key ? "var(--accent)" : "var(--text3)",
              letterSpacing: "0.08em",
            }}>
            {m.label}
          </button>
        ))}
        <select value={posFilter} onChange={e => setPosFilter(e.target.value as Position | "ALL")}
          className="px-3 py-1.5 rounded text-xs outline-none ml-auto"
          style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)" }}>
          <option value="ALL">All Positions</option>
          {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* Bar chart — top 15 (hidden for lower-is-better metrics and RAS) */}
      {!metric.lowerIsBetter && !metric.noChart && (
        <div className="rounded-lg p-6" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
          <SectionLabel text={`Top ${barData.length} — ${metric.label}`} />
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barData} margin={{ top: 5, right: 20, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: "#8fa3bf", fontSize: 10 }} axisLine={{ stroke: "var(--border)" }} tickLine={false} interval={0} angle={-30} textAnchor="end" />
              <YAxis domain={barDomain} tick={{ fill: "#8fa3bf", fontSize: 11 }} axisLine={{ stroke: "var(--border)" }} tickLine={false}
                tickFormatter={(v: number) => metric.format ? metric.format(v) : String(v)} />
              <Tooltip contentStyle={{ background: "var(--panel)", border: "1px solid var(--border)", fontSize: 12 }}
                formatter={(val: number) => [metric.format ? metric.format(val) : val, metric.label]} />
              <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                {barData.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={i === 0 ? 1 : 0.6} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Full leaderboard table */}
      <div className="rounded-lg overflow-hidden overflow-x-auto" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg2)" }}>
              {["Rk", "Prospect", "Pos", "School", metric.label, "Overall Rank", "Grade"].map(h => (
                <th key={h} style={{ padding: "8px 14px", textAlign: h === "Prospect" || h === "School" ? "left" : "center", fontSize: 10, fontWeight: 600, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leaders.map((p, i) => {
              const color = getPosAccent(p.position);
              const val = p[activeMetric] as number;
              return (
                <tr key={p.id} style={{ borderBottom: "1px solid var(--border)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)" }}>
                  <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 11, color: i < 3 ? "var(--gold)" : "var(--text3)", fontFamily: "var(--font-space-mono, monospace)", fontWeight: i < 3 ? 700 : 400 }}>{i + 1}</td>
                  <td style={{ padding: "9px 14px" }}>
                    <Link href={`/players/${p.slug || p.id}`} className="text-xs font-semibold hover:opacity-80" style={{ color: "var(--text)" }}>{p.name}</Link>
                  </td>
                  <td style={{ padding: "9px 14px", textAlign: "center" }}>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ color, background: `${color}18`, border: `1px solid ${color}30`, fontFamily: "var(--font-orbitron, monospace)" }}>{p.position}</span>
                  </td>
                  <td style={{ padding: "9px 14px", fontSize: 11, color: "var(--text3)" }}>{p.school}</td>
                  <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 13, fontWeight: 700, color: i === 0 ? "var(--accent)" : "var(--text)", fontFamily: "var(--font-space-mono, monospace)" }}>
                    {metric.format ? metric.format(val) : val}
                  </td>
                  <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 11, color: "var(--text2)", fontFamily: "var(--font-space-mono, monospace)" }}>#{p.overall_rank}</td>
                  <td style={{ padding: "9px 14px", textAlign: "center", fontSize: 12, fontWeight: 600, color: "var(--gold)", fontFamily: "var(--font-space-mono, monospace)" }}>{p.composite_grade}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [activeModule, setActiveModule] = useState<ModuleId>(1);

  return (
    <div className="min-h-screen" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>
      {/* Header */}
      <div className="px-4 md:px-8 py-5 border-b" style={{ borderColor: "var(--border)", background: "linear-gradient(180deg, rgba(0,229,255,0.04) 0%, transparent 100%)" }}>
        <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: "var(--accent)", letterSpacing: "0.15em" }}>Deep Dive</div>
        <h1 className="text-2xl md:text-3xl font-black" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>
          Analytics <span style={{ color: "var(--accent)" }}>Lab</span>
        </h1>
        <div className="flex gap-1 mt-4 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
          {MODULE_TABS.map(({ id, label }) => (
            <button key={id} onClick={() => setActiveModule(id as ModuleId)}
              className="px-3 md:px-4 py-2 rounded text-xs uppercase tracking-wider font-medium transition-all flex-shrink-0"
              style={{
                background: activeModule === id ? "rgba(0,229,255,0.12)" : "rgba(255,255,255,0.03)",
                border: activeModule === id ? "1px solid rgba(0,229,255,0.3)" : "1px solid var(--border)",
                color: activeModule === id ? "var(--accent)" : "var(--text3)",
                letterSpacing: "0.08em",
              }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 md:p-8">
        {activeModule === 1 && <ClassSummary />}
        {activeModule === 2 && <PositionScarcity />}
        {activeModule === 4 && <AthleticFreaks />}
        {activeModule === 5 && <CombineLeaders />}
      </div>
    </div>
  );
}
