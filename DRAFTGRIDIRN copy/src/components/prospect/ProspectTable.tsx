"use client";

import { Prospect, SortField } from "@/types";
import PositionBadge from "@/components/ui/PositionBadge";
import GradeBar from "@/components/ui/GradeBar";
import { formatHeight, formatForty, formatRAS } from "@/lib/utils";
import Link from "next/link";
import { getCollegeLogo } from "@/lib/college-logos";

interface ProspectTableProps {
  prospects: Prospect[];
  selectedId?: string;
  onSelect?: (prospect: Prospect) => void;
  sortField?: SortField;
  onSort?: (field: SortField) => void;
}


const SortHeader = ({
  field,
  label,
  current,
  onSort,
}: {
  field: SortField;
  label: string;
  current?: SortField;
  onSort?: (f: SortField) => void;
}) => (
  <span
    className="cursor-pointer select-none hover:text-accent transition-colors inline-block"
    onClick={() => onSort?.(field)}
    style={{ color: current === field ? "var(--accent)" : undefined }}
  >
    {label} {current === field ? "▼" : ""}
  </span>
);

/* eslint-disable @next/next/no-img-element */
function TeamFits({ fits }: { fits?: string[] }) {
  if (!fits || fits.length === 0) return <span style={{ color: "var(--text3)", fontSize: 11 }}>—</span>;
  return (
    <div className="flex items-center gap-1">
      {fits.map((abbr) => (
        <img
          key={abbr}
          src={`https://a.espncdn.com/i/teamlogos/nfl/500/${abbr.toLowerCase()}.png`}
          alt={abbr}
          title={abbr}
          width={20}
          height={20}
          style={{ borderRadius: 3, background: "rgba(255,255,255,0.06)" }}
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      ))}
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
  return (
    <div className="overflow-auto" style={{ maxHeight: "calc(100vh - 260px)" }}>
      <table className="w-full prospect-table text-sm" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ width: 44 }}>RK</th>
            <th style={{ textAlign: "left", minWidth: 160 }}>PROSPECT</th>
            <th>POS</th>
            <th className="hidden sm:table-cell" style={{ textAlign: "left", minWidth: 100 }}>SCHOOL</th>
            <th className="hidden sm:table-cell" style={{ minWidth: 120, textAlign: "left" }}>
              <SortHeader field="composite_grade" label="GRADE" current={sortField} onSort={onSort} />
            </th>
            <th className="hidden md:table-cell">
              <SortHeader field="ras_score" label="RAS" current={sortField} onSort={onSort} />
            </th>
            <th className="hidden md:table-cell">HT/WT</th>
            <th className="hidden md:table-cell">40-YD</th>
            <th className="hidden lg:table-cell" style={{ minWidth: 80, textAlign: "left" }}>FITS</th>
            <th className="hidden lg:table-cell" style={{ textAlign: "left", minWidth: 120 }}>COMP</th>
            <th>PROJ</th>
          </tr>
        </thead>
        <tbody>
          {prospects.map((p, idx) => (
            <tr
              key={p.id}
              className={`fade-in-up ${idx < 10 ? `stagger-${idx + 1}` : ""} ${
                selectedId === p.id ? "selected" : ""
              }`}
              onClick={() => onSelect?.(p)}
            >
              {/* Rank */}
              <td className="text-center">
                <span
                  className="text-xs font-bold"
                  style={{
                    color: idx < 3 ? "var(--gold)" : idx < 10 ? "var(--accent)" : "var(--text3)",
                    fontFamily: "var(--font-space-mono, monospace)",
                  }}
                >
                  {p.overall_rank}
                </span>
              </td>

              {/* Name */}
              <td>
                <Link
                  href={`/players/${p.slug || p.name.toLowerCase().replace(/\s+/g, "-")}`}
                  className="font-semibold hover:text-accent transition-colors"
                  style={{
                    color: "var(--text)",
                    fontFamily: "var(--font-barlow, sans-serif)",
                    fontSize: "14px",
                    letterSpacing: "0.02em",
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {p.name}
                </Link>
                {p.conference && (
                  <div
                    className="text-xs"
                    style={{ color: "var(--text3)", fontSize: "10px", letterSpacing: "0.05em" }}
                  >
                    {p.conference}
                  </div>
                )}
              </td>

              {/* Position */}
              <td className="text-center">
                <PositionBadge position={p.position} size="sm" />
              </td>

              {/* School */}
              <td className="hidden sm:table-cell">
                <div className="flex items-center gap-1.5">
                  {getCollegeLogo(p.school) && (
                    <img src={getCollegeLogo(p.school)!} alt={p.school} width={15} height={15} className="college-logo" style={{ objectFit: "contain", flexShrink: 0 }} />
                  )}
                  <span style={{ color: "var(--text2)", fontSize: "12px", fontFamily: "var(--font-barlow, sans-serif)" }}>
                    {p.school}
                  </span>
                </div>
              </td>

              {/* Grade bar */}
              <td className="hidden sm:table-cell" style={{ minWidth: 120 }}>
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
              <td className="hidden lg:table-cell" style={{ minWidth: 80 }}>
                <TeamFits fits={p.team_fits} />
              </td>

              {/* Comp */}
              <td className="hidden lg:table-cell">
                <span
                  style={{
                    color: "var(--text2)",
                    fontSize: "11px",
                    fontFamily: "var(--font-barlow, sans-serif)",
                    fontStyle: "italic",
                  }}
                >
                  {p.player_comp || "---"}
                </span>
              </td>

              {/* Projection */}
              <td className="text-center">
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
                          : "rgba(74,96,128,0.1)",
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
  );
}
