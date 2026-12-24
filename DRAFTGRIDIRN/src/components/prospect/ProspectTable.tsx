"use client";

import { Prospect, SortField, type RoundProjection } from "@/types";
import PositionBadge from "@/components/ui/PositionBadge";
import GradeBar from "@/components/ui/GradeBar";
import Headshot from "@/components/ui/Headshot";
import { formatHeight, formatForty, formatRAS } from "@/lib/utils";
import Link from "next/link";
import { CollegeLogo, TeamLogo } from "@/components/ui/Logos";
import { SEED_PROSPECTS } from "@/lib/prospects-data";

// These columns appear once anyone in the class has a value for them.
const HAS_FITS = SEED_PROSPECTS.some((p) => p.team_fits?.length);
/** Written out where there is room for it, on phones. */
const ROUNDS: Record<RoundProjection, string> = {
  R1: "Round 1", R2: "Round 2", R3: "Round 3", "R4-7": "Rounds 4-7", UDFA: "Undrafted",
};
const HAS_COMPS = SEED_PROSPECTS.some((p) => p.player_comp);

interface ProspectTableProps {
  prospects: Prospect[];
  selectedId?: string;
  onSelect?: (prospect: Prospect) => void;
  sortField?: SortField;
  onSort?: (field: SortField) => void;
}


function SortHeader({ field, label, current, onSort }: {
  field: SortField;
  label: string;
  current?: SortField;
  onSort?: (field: SortField) => void;
}) {
  const active = current === field;
  return (
    <button
      onClick={() => onSort?.(field)}
      className="uppercase hover:text-accent transition-colors"
      style={{ color: active ? "var(--accent)" : undefined, letterSpacing: "inherit" }}
    >
      {label}{active && <span aria-hidden="true"> ▼</span>}
    </button>
  );
}

function TeamFits({ fits }: { fits?: string[] }) {
  if (!fits?.length) return <span style={{ color: "var(--text3)" }}>—</span>;
  return (
    <div className="flex items-center gap-1">
      {fits.map((abbr) => <TeamLogo key={abbr} abbr={abbr} size={20} />)}
    </div>
  );
}

export default function ProspectTable({
  prospects,
  selectedId,
  onSelect,
  sortField,
  onSort,
}: ProspectTableProps) {
  if (!prospects.length) {
    return <p className="px-4 md:px-6 py-10 text-[17px]" style={{ color: "var(--text2)" }}>No players match. Try another name, school or position.</p>;
  }
  return (
    <div className="md:h-full md:overflow-auto">
      <table className="w-full prospect-table text-sm" style={{ borderCollapse: "collapse" }}>
        <thead className="hidden md:table-header-group">
          <tr>
            <th style={{ width: 44 }}>RK</th>
            <th style={{ textAlign: "left", minWidth: 160 }}>PROSPECT</th>
            <th>POS</th>
            <th className="hidden md:table-cell" style={{ textAlign: "left", minWidth: 100 }}>SCHOOL</th>
            <th className="hidden md:table-cell" style={{ minWidth: 120, textAlign: "left" }}>
              <SortHeader field="composite_grade" label="GRADE" current={sortField} onSort={onSort} />
            </th>
            <th className="hidden md:table-cell">
              <SortHeader field="ras_score" label="RAS" current={sortField} onSort={onSort} />
            </th>
            <th className="hidden md:table-cell">HT/WT</th>
            <th className="hidden md:table-cell">40-YD</th>
            {HAS_FITS && <th className="hidden lg:table-cell" style={{ minWidth: 80, textAlign: "left" }}>FITS</th>}
            {HAS_COMPS && <th className="hidden lg:table-cell" style={{ textAlign: "left", minWidth: 120 }}>COMP</th>}
            <th>PROJ</th>
          </tr>
        </thead>
        <tbody>
          {prospects.map((p) => (
            <tr
              key={p.id}
              className={selectedId === p.id ? "selected" : undefined}
              onClick={() => onSelect?.(p)}
            >
              {/* Rank */}
              <td className="text-center">
                <span
                  className="prospect-rank text-xs font-bold"
                  style={{
                    color: p.overall_rank <= 3 ? "var(--gold)" : p.overall_rank <= 10 ? "var(--accent)" : "var(--text3)",
                    fontFamily: "var(--font-space-mono, monospace)",
                  }}
                >
                  {p.overall_rank}
                </span>
              </td>

              {/* Name */}
              <td>
                <div className="flex items-center gap-3 md:gap-2.5">
                  <Headshot prospect={p} />
                  <div className="min-w-0">
                    <Link
                      href={`/players/${p.slug}`}
                      className="text-xl leading-tight font-bold md:text-sm md:font-semibold md:tracking-[0.02em] hover:text-accent transition-colors"
                      style={{ color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {p.name}
                    </Link>
                    <div className="md:hidden text-base leading-tight" style={{ color: "var(--text2)" }}>
                      <b style={{ color: "var(--text)" }}>{p.position}</b> {p.school}
                    </div>
                    {p.conference && (
                      <div
                        className="hidden md:block text-xs"
                        style={{ color: "var(--text3)", fontSize: "11px", letterSpacing: "0.05em" }}
                      >
                        {p.conference}
                      </div>
                    )}
                  </div>
                </div>
              </td>

              {/* Position */}
              <td className="hidden md:table-cell text-center">
                <PositionBadge position={p.position} size="sm" />
              </td>

              {/* School */}
              <td className="hidden md:table-cell">
                <div className="flex items-center gap-1.5">
                  <CollegeLogo school={p.school} size={15} />
                  <span style={{ color: "var(--text2)", fontSize: "12px", fontFamily: "var(--font-barlow, sans-serif)" }}>
                    {p.school}
                  </span>
                </div>
              </td>

              {/* Grade bar */}
              <td className="hidden md:table-cell" style={{ minWidth: 120 }}>
                <GradeBar grade={p.composite_grade} />
              </td>

              {/* RAS */}
              <td className="hidden md:table-cell text-center">
                <span
                  className="text-xs font-bold"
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

              {/* HT/WT */}
              <td className="hidden md:table-cell text-center whitespace-nowrap">
                <span
                  style={{
                    color: "var(--text2)",
                    fontFamily: "var(--font-space-mono, monospace)",
                    fontSize: "11px",
                  }}
                >
                  {formatHeight(p.height_in)} / {p.weight_lbs || "—"}
                </span>
              </td>

              {/* 40 time */}
              <td className="hidden md:table-cell text-center">
                <span
                  style={{
                    color: "var(--text2)",
                    fontFamily: "var(--font-space-mono, monospace)",
                    fontSize: "12px",
                  }}
                >
                  {formatForty(p.forty_time)}
                </span>
              </td>

              {/* Team Fits */}
              {HAS_FITS && (
                <td className="hidden lg:table-cell" style={{ minWidth: 80 }}>
                  <TeamFits fits={p.team_fits} />
                </td>
              )}

              {/* Comp */}
              {HAS_COMPS && <td className="hidden lg:table-cell">
                <span
                  style={{
                    color: "var(--text2)",
                    fontSize: "11px",
                    fontFamily: "var(--font-barlow, sans-serif)",
                    fontStyle: "italic",
                  }}
                >
                  {p.player_comp || "—"}
                </span>
              </td>}

              {/* Projection */}
              <td className="md:hidden whitespace-nowrap text-right text-base" style={{ color: "var(--text2)" }}>
                {p.round_projection && ROUNDS[p.round_projection]}
              </td>
              <td className="hidden md:table-cell text-center">
                {p.round_projection && (
                  <span
                    className="text-xs px-1.5 py-0.5 rounded"
                    style={{
                      color:
                        p.round_projection === "R1"
                          ? "var(--accent3)"
                          : p.round_projection === "R2"
                          ? "var(--accent)"
                          : "var(--text3)",
                      background:
                        p.round_projection === "R1"
                          ? "rgba(127,255,0,0.1)"
                          : p.round_projection === "R2"
                          ? "rgba(0,229,255,0.08)"
                          : "var(--track-bg)",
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
  );
}
