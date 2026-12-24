"use client";

import { useState, useMemo, useEffect } from "react";
import { Position, POSITIONS, OFFENSE_POSITIONS, DEFENSE_POSITIONS, SPECIAL_POSITIONS } from "@/types";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import { alpha, downloadCsv, formatHeight, formatForty, formatRAS, getPositionColor } from "@/lib/utils";
import PositionBadge from "@/components/ui/PositionBadge";
import GradeBar from "@/components/ui/GradeBar";
import { CollegeLogo } from "@/components/ui/Logos";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HEADSHOTS } from "@/lib/headshots";

// The column appears once anyone in the class has a comparison.
const HAS_COMPS = SEED_PROSPECTS.some((p) => p.player_comp);

type ViewMode = "table" | "grid";
type SideGroup = "ALL" | "OFFENSE" | "DEFENSE" | "SPECIAL";

export default function ProspectsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [sideGroup, setSideGroup] = useState<SideGroup>("ALL");
  const [posFilter, setPosFilter] = useState<Position | "">("");
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  // Supports links and search engines that open /players?q=name.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
  }, []);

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

    downloadCsv(`draft-gridiron-prospects-${DRAFT_YEAR}.csv`, [headers, ...rows]);
  };

  const handleSideGroup = (g: SideGroup) => {
    setSideGroup(g);
    setPosFilter("");
  };

  const visiblePositions = useMemo((): Position[] | null => {
    if (sideGroup === "OFFENSE") return OFFENSE_POSITIONS;
    if (sideGroup === "DEFENSE") return DEFENSE_POSITIONS;
    if (sideGroup === "SPECIAL") return SPECIAL_POSITIONS;
    return null; // ALL — show every position pill
  }, [sideGroup]);

  const query = search.trim().toLowerCase();
  const filtered = SEED_PROSPECTS.filter((p) => {
    if (posFilter ? p.position !== posFilter : visiblePositions && !visiblePositions.includes(p.position)) return false;
    return !query || p.name.toLowerCase().includes(query) || p.school.toLowerCase().includes(query);
  });

  return (
    <div className="min-h-screen" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>
      {/* Page header */}
      <div
        className="px-4 md:px-8 py-5 border-b"
        style={{
          borderColor: "var(--border)",
        }}
      >
        {/* Title row */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1
              className="text-2xl md:text-3xl font-black tracking-tight"
              style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}
            >
              {DRAFT_YEAR} Prospect <span style={{ color: "var(--accent)" }}>Database</span>
            </h1>
          </div>

          {/* View toggle — top right */}
          <div className="flex rounded overflow-hidden flex-shrink-0 mt-1" style={{ border: "1px solid var(--border)" }}>
            {(["table", "grid"] as ViewMode[]).map((v) => (
              <button
                key={v}
                aria-pressed={viewMode === v}
                aria-label={`${v} view`}
                onClick={() => setViewMode(v)}
                className="px-3 py-2 text-xs uppercase tracking-wider transition"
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
            placeholder="Search name, school…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg text-sm"
            style={{
              background: "var(--tint)",
              border: `1px solid ${search ? "rgba(0,229,255,0.4)" : "var(--border)"}`,
              color: "var(--text)",
              fontFamily: "var(--font-barlow, sans-serif)",
            }}
          />
        </div>

        {/* Group buttons row */}
        <div className="flex items-center gap-2 mt-3">
          {(["ALL", "OFFENSE", "DEFENSE", "SPECIAL"] as SideGroup[]).map((g) => (
            <button
              key={g}
              onClick={() => handleSideGroup(g)}
              className="text-[11px] px-3 py-1.5 rounded transition uppercase tracking-wider font-semibold flex-shrink-0"
              style={{
                background: sideGroup === g ? "rgba(0,229,255,0.12)" : "var(--tint)",
                border: `1px solid ${sideGroup === g ? "rgba(0,229,255,0.3)" : "var(--tint)"}`,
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
                className="text-[11px] px-2.5 py-1 rounded transition uppercase tracking-wider font-medium"
                style={{
                  background: active ? alpha(color, 9) : "var(--tint)",
                  border: `1px solid ${active ? alpha(color, 31) : "var(--border)"}`,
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
          className="text-[11px] px-3 py-1 rounded uppercase tracking-wider transition-opacity hover:opacity-80"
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
                  {HAS_COMPS && <th style={{ textAlign: "left" }}>COMP</th>}
                  <th>PROJ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => router.push(`/players/${p.slug}`)}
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
                      <Link
                        href={`/players/${p.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold"
                        style={{
                          color: "var(--text)",
                          fontFamily: "var(--font-barlow, sans-serif)",
                          fontSize: "14px",
                        }}
                      >
                        {p.name}
                      </Link>
                    </td>
                    <td className="text-center">
                      <PositionBadge position={p.position} size="sm" />
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <CollegeLogo school={p.school} size={15} />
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
                    {HAS_COMPS && <td>
                      <span style={{ color: "var(--text2)", fontSize: "11px", fontStyle: "italic" }}>
                        {p.player_comp || "—"}
                      </span>
                    </td>}
                    <td className="text-center">
                      {p.round_projection && (
                        <span
                          className="text-xs px-1.5 py-0.5 rounded"
                          style={{
                            color: p.round_projection === "R1" ? "var(--accent3)" : "var(--text3)",
                            background: p.round_projection === "R1" ? "rgba(127,255,0,0.1)" : "rgba(74,96,128,0.1)",
                            fontFamily: "var(--font-space-mono, monospace)",
                            fontSize: "11px",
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
                  href={`/players/${p.slug}`}
                  className="block rounded-lg p-4 transition duration-200 hover:translate-y-[-2px]"
                  style={{
                    background: "var(--panel)",
                    border: `1px solid var(--border)`,
                  }}
                >
                  {/* Headshot */}
                  <div
                    className="w-full aspect-square rounded-lg mb-3 flex items-center justify-center overflow-hidden"
                    style={{
                      background: alpha(posColor, 6),
                      border: `1px solid ${alpha(posColor, 15)}`,
                    }}
                  >
                    {HEADSHOTS[p.id] ? (
                      <img
                        src={HEADSHOTS[p.id]}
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
                        display: HEADSHOTS[p.id] ? "none" : "flex",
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
                    <CollegeLogo school={p.school} size={15} />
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
