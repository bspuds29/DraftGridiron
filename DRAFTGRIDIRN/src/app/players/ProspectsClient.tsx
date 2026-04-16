"use client";

import { useState, useMemo } from "react";
import { Position, POSITIONS } from "@/types";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { formatHeight, formatForty, formatRAS, getPositionColor } from "@/lib/utils";
import PositionBadge from "@/components/ui/PositionBadge";
import GradeBar from "@/components/ui/GradeBar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCollegeLogo } from "@/lib/college-logos";
import headshotMap from "@/lib/cfbd-headshots.json";

type ViewMode = "table" | "grid";
type SideGroup = "ALL" | "OFFENSE" | "DEFENSE" | "SPECIAL";

const OFFENSE_POSITIONS: Position[] = ["QB", "RB", "WR", "TE", "OT", "IOL"];
const DEFENSE_POSITIONS: Position[] = ["EDGE", "DL", "LB", "CB", "S"];
const SPECIAL_POSITIONS: Position[] = ["K", "P"];

export default function ProspectsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [sideGroup, setSideGroup] = useState<SideGroup>("ALL");
  const [posFilter, setPosFilter] = useState<Position | "">("");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [confFilter] = useState("");

  const exportCsv = () => {
    const headers = [
      "Rank", "Name", "Position", "School", "Conference", "Class",
      "Composite Grade", "Round Projection", "Overall Rank", "Pos Rank",
      "Height (in)", "Weight (lbs)", "40-Yard", "RAS", "Vertical (in)",
      "Broad Jump (in)", "3-Cone", "Shuttle", "Bench Press",
      "Player Comp", "Team Fits",
    ];
    const rows = filtered.map((p) => [
      p.overall_rank,
      p.name,
      p.position,
      p.school,
      p.conference ?? "",
      p.class_year ?? "",
      p.composite_grade,
      p.round_projection ?? "",
      p.overall_rank,
      p.positional_rank ?? "",
      p.height_in ?? "",
      p.weight_lbs ?? "",
      p.forty_time ?? "",
      p.ras_score ?? "",
      p.vertical_in ?? "",
      p.broad_jump_in ?? "",
      p.three_cone ?? "",
      p.shuttle ?? "",
      p.bench_press ?? "",
      p.player_comp ?? "",
      (p.team_fits ?? []).join("|"),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iknowball_prospects_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSideGroup = (g: SideGroup) => {
    setSideGroup(g);
    setPosFilter("");
  };

  const visiblePositions = useMemo(() => {
    if (sideGroup === "OFFENSE") return OFFENSE_POSITIONS;
    if (sideGroup === "DEFENSE") return DEFENSE_POSITIONS;
    if (sideGroup === "SPECIAL") return SPECIAL_POSITIONS;
    return null; // ALL — show every position pill
  }, [sideGroup]);

  const filtered = useMemo(() => {
    let list = [...SEED_PROSPECTS];
    if (posFilter) list = list.filter((p) => p.position === posFilter);
    else if (sideGroup === "OFFENSE") list = list.filter((p) => OFFENSE_POSITIONS.includes(p.position));
    else if (sideGroup === "DEFENSE") list = list.filter((p) => DEFENSE_POSITIONS.includes(p.position));
    else if (sideGroup === "SPECIAL") list = list.filter((p) => SPECIAL_POSITIONS.includes(p.position));
    if (confFilter) list = list.filter((p) => p.conference === confFilter);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.school.toLowerCase().includes(q)
      );
    }
    return list;
  }, [search, posFilter, sideGroup, confFilter]);

  return (
    <div className="min-h-screen" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>
      {/* Page header */}
      <div
        className="px-4 md:px-8 py-5 border-b"
        style={{
          borderColor: "var(--border)",
          background: "linear-gradient(180deg, rgba(0,229,255,0.04) 0%, transparent 100%)",
        }}
      >
        {/* Title row */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div
              className="text-[10px] uppercase tracking-widest mb-1"
              style={{ color: "var(--accent)", letterSpacing: "0.15em" }}
            >
              2026 NFL Draft
            </div>
            <h1
              className="text-2xl md:text-3xl font-black tracking-tight"
              style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}
            >
              Prospect <span style={{ color: "var(--accent)" }}>Database</span>
            </h1>
          </div>

          {/* View toggle — top right */}
          <div className="flex rounded overflow-hidden flex-shrink-0 mt-1" style={{ border: "1px solid var(--border)" }}>
            {(["table", "grid"] as ViewMode[]).map((v) => (
              <button
                key={v}
                onClick={() => setViewMode(v)}
                className="px-3 py-2 text-xs uppercase tracking-wider transition-all"
                style={{
                  background: viewMode === v ? "rgba(0,229,255,0.12)" : "transparent",
                  color: viewMode === v ? "var(--accent)" : "var(--text3)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.06em",
                }}
              >
                {v === "table" ? "≡" : "⊞"}
                <span className="hidden sm:inline ml-1">{v}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Search bar — full width row */}
        <div className="mt-4">
          <input
            type="text"
            placeholder="Search name, school..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg text-sm outline-none"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: `1px solid ${search ? "rgba(0,229,255,0.4)" : "var(--border)"}`,
              color: "var(--text)",
              fontFamily: "var(--font-barlow, sans-serif)",
              boxShadow: search ? "0 0 0 2px rgba(0,229,255,0.08)" : "none",
            }}
          />
        </div>

        {/* Group buttons row */}
        <div className="flex items-center gap-2 mt-3">
          {(["ALL", "OFFENSE", "DEFENSE", "SPECIAL"] as SideGroup[]).map((g) => (
            <button
              key={g}
              onClick={() => handleSideGroup(g)}
              className="text-[10px] px-3 py-1.5 rounded transition-all uppercase tracking-wider font-semibold flex-shrink-0"
              style={{
                background: sideGroup === g ? "rgba(0,229,255,0.12)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${sideGroup === g ? "rgba(0,229,255,0.3)" : "rgba(255,255,255,0.06)"}`,
                color: sideGroup === g ? "var(--accent)" : "var(--text3)",
                fontFamily: "var(--font-barlow, sans-serif)",
                letterSpacing: "0.08em",
              }}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Position pills row */}
        <div className="flex flex-wrap gap-1.5 mt-2">
          {(visiblePositions ?? POSITIONS).map((pos) => {
            const { color } = getPositionColor(pos);
            const active = posFilter === pos;
            const label = pos === "K" ? "Kicker" : pos === "P" ? "Punter" : pos;
            return (
              <button
                key={pos}
                onClick={() => setPosFilter(active ? "" : pos)}
                className="text-[10px] px-2.5 py-1 rounded transition-all uppercase tracking-wider font-medium"
                style={{
                  background: active ? `${color}18` : "rgba(255,255,255,0.04)",
                  border: `1px solid ${active ? `${color}50` : "rgba(255,255,255,0.06)"}`,
                  color: active ? color : "var(--text3)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Count bar */}
      <div
        className="px-4 md:px-8 py-2 border-b flex items-center justify-between"
        style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
      >
        <span
          className="text-xs"
          style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}
        >
          {filtered.length} of {SEED_PROSPECTS.length} prospects
        </span>
        <button
          onClick={exportCsv}
          className="text-[10px] px-3 py-1 rounded uppercase tracking-wider transition-opacity hover:opacity-80"
          style={{
            background: "rgba(0,229,255,0.08)",
            border: "1px solid rgba(0,229,255,0.2)",
            color: "var(--accent)",
            fontFamily: "var(--font-barlow, sans-serif)",
          }}
        >
          Export CSV
        </button>
      </div>

      {/* Content */}
      <div className="px-4 md:px-8 py-4 md:py-6">
        {viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full prospect-table text-sm" style={{ borderCollapse: "collapse", minWidth: 700 }}>
              <thead>
                <tr>
                  <th style={{ width: 44 }}>RK</th>
                  <th style={{ textAlign: "left", minWidth: 200 }}>PROSPECT</th>
                  <th>POS</th>
                  <th style={{ textAlign: "left" }}>SCHOOL</th>
                  <th>CONF</th>
                  <th style={{ minWidth: 130 }}>GRADE</th>
                  <th>RAS</th>
                  <th>HT</th>
                  <th>WT</th>
                  <th>40-YD</th>
                  <th style={{ textAlign: "left" }}>COMP</th>
                  <th>PROJ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, idx) => (
                  <tr
                    key={p.id}
                    className={`fade-in-up ${idx < 10 ? `stagger-${idx + 1}` : ""}`}
                    onClick={() => router.push(`/players/${p.slug || p.name.toLowerCase().replace(/\s+/g, "-")}`)}
                    style={{ cursor: "pointer" }}
                  >
                    <td className="text-center">
                      <span
                        className="text-xs font-bold"
                        style={{
                          color:
                            p.overall_rank <= 3
                              ? "var(--gold)"
                              : p.overall_rank <= 10
                              ? "var(--accent)"
                              : "var(--text3)",
                          fontFamily: "var(--font-space-mono, monospace)",
                        }}
                      >
                        {p.overall_rank}
                      </span>
                    </td>
                    <td>
                      <span
                        className="font-semibold"
                        style={{
                          color: "var(--text)",
                          fontFamily: "var(--font-barlow, sans-serif)",
                          fontSize: "14px",
                        }}
                      >
                        {p.name}
                      </span>
                    </td>
                    <td className="text-center">
                      <PositionBadge position={p.position} size="sm" />
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        {getCollegeLogo(p.school) && (
                          <img
                            src={getCollegeLogo(p.school)!}
                            alt={p.school}
                            width={15}
                            height={15}
                            className="college-logo"
                            style={{ objectFit: "contain", flexShrink: 0 }}
                          />
                        )}
                        <span style={{ color: "var(--text2)", fontSize: "12px" }}>{p.school}</span>
                      </div>
                    </td>
                    <td className="text-center">
                      <span style={{ color: "var(--text3)", fontSize: "11px" }}>{p.conference}</span>
                    </td>
                    <td style={{ minWidth: 130 }}>
                      <GradeBar grade={p.composite_grade} />
                    </td>
                    <td className="text-center">
                      <span
                        style={{
                          color:
                            (p.ras_score || 0) >= 9
                              ? "var(--accent3)"
                              : (p.ras_score || 0) >= 7.5
                              ? "var(--accent)"
                              : "var(--text2)",
                          fontFamily: "var(--font-space-mono, monospace)",
                          fontSize: "12px",
                        }}
                      >
                        {formatRAS(p.ras_score)}
                      </span>
                    </td>
                    <td className="text-center">
                      <span style={{ color: "var(--text2)", fontSize: "11px", fontFamily: "var(--font-space-mono, monospace)" }}>
                        {formatHeight(p.height_in)}
                      </span>
                    </td>
                    <td className="text-center">
                      <span style={{ color: "var(--text2)", fontSize: "11px", fontFamily: "var(--font-space-mono, monospace)" }}>
                        {p.weight_lbs || "—"}
                      </span>
                    </td>
                    <td className="text-center">
                      <span style={{ color: "var(--text2)", fontSize: "11px", fontFamily: "var(--font-space-mono, monospace)" }}>
                        {formatForty(p.forty_time)}
                      </span>
                    </td>
                    <td>
                      <span style={{ color: "var(--text2)", fontSize: "11px", fontStyle: "italic" }}>
                        {p.player_comp || "—"}
                      </span>
                    </td>
                    <td className="text-center">
                      {p.round_projection && (
                        <span
                          className="text-xs px-1.5 py-0.5 rounded"
                          style={{
                            color: p.round_projection === "R1" ? "var(--accent3)" : "var(--text3)",
                            background: p.round_projection === "R1" ? "rgba(127,255,0,0.1)" : "rgba(74,96,128,0.1)",
                            fontFamily: "var(--font-space-mono, monospace)",
                            fontSize: "10px",
                          }}
                        >
                          {p.round_projection}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filtered.map((p) => {
              const { color: posColor } = getPositionColor(p.position);
              return (
                <Link
                  key={p.id}
                  href={`/players/${p.slug || p.name.toLowerCase().replace(/\s+/g, "-")}`}
                  className="block rounded-lg p-4 transition-all duration-200 hover:translate-y-[-2px]"
                  style={{
                    background: "var(--panel)",
                    border: `1px solid var(--border)`,
                  }}
                >
                  {/* Headshot */}
                  <div
                    className="w-full aspect-square rounded-lg mb-3 flex items-center justify-center overflow-hidden"
                    style={{
                      background: `${posColor}10`,
                      border: `1px solid ${posColor}25`,
                    }}
                  >
                    {(headshotMap as Record<string, string>)[p.id] ? (
                      <img
                        src={(headshotMap as Record<string, string>)[p.id]}
                        alt={p.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }}
                        onError={(e) => {
                          const el = e.currentTarget;
                          el.style.display = "none";
                          const fallback = el.nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = "flex";
                        }}
                      />
                    ) : null}
                    <div
                      className="w-full h-full items-center justify-center text-4xl font-bold"
                      style={{
                        display: (headshotMap as Record<string, string>)[p.id] ? "none" : "flex",
                        color: posColor,
                        fontFamily: "var(--font-orbitron, monospace)",
                      }}
                    >
                      {p.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                    </div>
                  </div>
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <span
                      className="font-semibold text-sm leading-tight"
                      style={{ color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)" }}
                    >
                      {p.name}
                    </span>
                    <PositionBadge position={p.position} size="sm" />
                  </div>
                  <div className="flex items-center gap-1 text-xs mb-2" style={{ color: "var(--text3)" }}>
                    {getCollegeLogo(p.school) && (
                      <img src={getCollegeLogo(p.school)!} alt={p.school} width={13} height={13} className="college-logo" style={{ objectFit: "contain", flexShrink: 0 }} />
                    )}
                    {p.school}
                  </div>
                  <GradeBar grade={p.composite_grade} height={3} />
                  <div
                    className="text-xs mt-2"
                    style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}
                  >
                    #{p.overall_rank} · RAS {formatRAS(p.ras_score)}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
