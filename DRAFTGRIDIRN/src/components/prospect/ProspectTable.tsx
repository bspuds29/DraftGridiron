"use client";

import { Prospect, SortField } from "@/types";
import PositionBadge from "@/components/ui/PositionBadge";
import GradeBar from "@/components/ui/GradeBar";
import Headshot from "@/components/ui/Headshot";
import DeclaredMark from "./DeclaredMark";
import FollowStar from "./FollowStar";
import { formatHeight, formatForty, formatRAS, ROUND_NAMES } from "@/lib/utils";
import Link from "next/link";
import { CollegeLogo, TeamLogo } from "@/components/ui/Logos";
import { SEED_PROSPECTS } from "@/lib/prospects-data";

// These columns appear once anyone in the class has a value for them.
const HAS_FITS = SEED_PROSPECTS.some((p) => p.team_fits?.length);
const HAS_RAS = SEED_PROSPECTS.some((p) => p.ras_score);
const HAS_FORTY = SEED_PROSPECTS.some((p) => p.forty_time);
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
      className="hover:text-accent transition-colors"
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
      <table className="w-full prospect-table text-base" style={{ borderCollapse: "collapse" }}>
        <thead className="hidden md:table-header-group">
          <tr>
            <th style={{ width: 60 }}>Rank</th>
            <th style={{ width: 44 }}><span className="sr-only">Follow</span></th>
            <th style={{ textAlign: "left", minWidth: 210 }}>Prospect</th>
            <th>Position</th>
            <th className="hidden md:table-cell" style={{ textAlign: "left", minWidth: 100 }}>School</th>
            <th className="hidden md:table-cell" style={{ minWidth: 120, textAlign: "left" }}>
              <SortHeader field="composite_grade" label="Grade" current={sortField} onSort={onSort} />
            </th>
            {HAS_RAS && <th className="hidden md:table-cell">
              <SortHeader field="ras_score" label="RAS" current={sortField} onSort={onSort} />
            </th>}
            <th className="hidden xl:table-cell">Height, weight</th>
            {HAS_FORTY && <th className="hidden md:table-cell">40-yard</th>}
            {HAS_FITS && <th className="hidden lg:table-cell" style={{ minWidth: 80, textAlign: "left" }}>Fits</th>}
            {HAS_COMPS && <th className="hidden lg:table-cell" style={{ textAlign: "left", minWidth: 120 }}>Plays like</th>}
            <th>Projected</th>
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
                  className="prospect-rank text-lg font-bold"
                  style={{
                    color: p.overall_rank <= 3 ? "var(--gold)" : p.overall_rank <= 10 ? "var(--accent)" : "var(--text3)",
                  }}
                >
                  {p.overall_rank}
                </span>
              </td>

              {/* Phones have the star on the cards and the player pages, where there is room */}
              <td className="hidden md:table-cell !p-0 text-center"><FollowStar player={p} /></td>

              {/* Name */}
              <td>
                <div className="flex items-center gap-3 md:gap-2.5">
                  <Headshot prospect={p} />
                  <div className="min-w-0">
                    <Link
                      href={`/players/${p.slug}`}
                      className="text-xl leading-tight font-bold md:text-[19px] hover:text-accent transition-colors"
                      style={{ color: "var(--text)" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {p.name}
                    </Link>
                    <div className="md:hidden text-base leading-tight" style={{ color: "var(--text2)" }}>
                      <b style={{ color: "var(--text)" }}>{p.position}</b> {p.school}
                      {p.entry?.status === "declared" && <DeclaredMark />}
                    </div>
                    <div
                      className="hidden md:block text-[15px] leading-tight"
                      style={{ color: "var(--text3)" }}
                    >
                      {p.conference}
                      {p.entry?.status === "declared" && <DeclaredMark />}
                    </div>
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
                  <span style={{ color: "var(--text2)", fontSize: "17px" }}>
                    {p.school}
                  </span>
                </div>
              </td>

              {/* Grade bar */}
              <td className="hidden md:table-cell" style={{ minWidth: 120 }}>
                <GradeBar grade={p.composite_grade} />
              </td>

              {/* RAS */}
              {HAS_RAS && <td className="hidden md:table-cell text-center">
                <span
                  className="text-[15px] font-bold"
                  style={{
                    color:
                      (p.ras_score || 0) >= 9
                        ? "var(--accent3)"
                        : (p.ras_score || 0) >= 7.5
                        ? "var(--accent)"
                        : "var(--text2)",
                    fontSize: "17px",
                  }}
                >
                  {formatRAS(p.ras_score)}
                </span>
              </td>}

              {/* HT/WT */}
              <td className="hidden xl:table-cell text-center whitespace-nowrap">
                <span
                  style={{
                    color: "var(--text2)",
                    fontSize: "17px",
                  }}
                >
                  {[p.height_in && formatHeight(p.height_in), p.weight_lbs && `${p.weight_lbs} lbs`].filter(Boolean).join(", ") || "—"}
                </span>
              </td>

              {/* 40 time */}
              {HAS_FORTY && <td className="hidden md:table-cell text-center">
                <span
                  style={{
                    color: "var(--text2)",
                    fontSize: "17px",
                  }}
                >
                  {formatForty(p.forty_time)}
                </span>
              </td>}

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
                    fontSize: "17px",
                    fontStyle: "italic",
                  }}
                >
                  {p.player_comp || "—"}
                </span>
              </td>}

              {/* Projection */}
              <td className="md:hidden whitespace-nowrap text-right text-base" style={{ color: "var(--text2)" }}>
                {p.round_projection && ROUND_NAMES[p.round_projection]}
              </td>
              <td className="hidden md:table-cell text-center">
                {p.round_projection && (
                  <span
                    className="px-2 py-0.5 rounded whitespace-nowrap"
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
                      fontSize: "17px",
                    }}
                  >
                    {ROUND_NAMES[p.round_projection]}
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
