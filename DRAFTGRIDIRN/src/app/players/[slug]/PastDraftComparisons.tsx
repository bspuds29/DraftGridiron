"use client";

import { DRAFT_YEAR } from "@/lib/site";
import { formatBroadJump, alpha } from "@/lib/utils";
import type { Prospect } from "@/types";

export interface HistoricalMatch {
  name: string;
  pos: string;
  school: string;
  year: number;
  ht: number | null;
  wt: number | null;
  forty: number | null;
  vertical: number | null;
  broad: number | null;
  bench: number | null;
  cone: number | null;
  shuttle: number | null;
  similarity: number;
}

interface Props {
  prospect: Prospect;
  matches: HistoricalMatch[];
  posColor: string;
}

function fmtHt(inches: number | null | undefined): string {
  if (inches == null) return "—";
  const ft = Math.floor(inches / 12);
  const inch = inches % 12;
  return `${ft}'${inch % 1 === 0 ? String(Math.round(inch)) : inch.toFixed(1)}"`;
}

function fmtDec(val: number | null | undefined, d = 2): string {
  if (val == null) return "—";
  return val.toFixed(d);
}

function fmtIn(val: number | null | undefined): string {
  if (val == null) return "—";
  return `${val % 1 === 0 ? String(Math.round(val)) : val.toFixed(1)}"`;
}

export default function PastDraftComparisons({ prospect, matches, posColor }: Props) {
  if (matches.length === 0) {
    const beforeCombine = prospect.listed_size && prospect.draft_year === DRAFT_YEAR;
    return (
      <div
        className="rounded-lg p-8 text-center"
        style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
      >
        <div className="text-3xl mb-3" style={{ color: "var(--border2)" }}>◈</div>
        <p
          className="text-sm uppercase tracking-widest"
          style={{ color: "var(--text3)", letterSpacing: "0.1em" }}
        >
          {beforeCombine ? "Waiting for the Combine" : "No Historical Matches"}
        </p>
        <p className="text-xs mt-2" style={{ color: "var(--text3)" }}>
          {beforeCombine
            ? "Comparisons are based on NFL Combine results, which are not available for this player yet"
            : `${prospect.name} did not participate in the NFL Combine or no similar historical prospects were found`}
        </p>
      </div>
    );
  }

  interface MeasRow {
    label: string;
    prospectVal: number | null | undefined;
    matchVals: (number | null)[];
    format: (v: number | null | undefined) => string;
    higherIsBetter: boolean;
  }

  const allRows: MeasRow[] = [
    {
      label: "Height",
      prospectVal: prospect.height_in,
      matchVals: matches.map((m) => m.ht),
      format: fmtHt,
      higherIsBetter: true,
    },
    {
      label: "Weight",
      prospectVal: prospect.weight_lbs,
      matchVals: matches.map((m) => m.wt),
      format: (v) => (v == null ? "—" : `${Math.round(v)} lbs`),
      higherIsBetter: true,
    },
    {
      label: "40-Yard Dash",
      prospectVal: prospect.forty_time,
      matchVals: matches.map((m) => m.forty),
      format: (v) => (v == null ? "—" : `${fmtDec(v, 2)}s`),
      higherIsBetter: false,
    },
    {
      label: "Vertical",
      prospectVal: prospect.vertical_in,
      matchVals: matches.map((m) => m.vertical),
      format: fmtIn,
      higherIsBetter: true,
    },
    {
      label: "Broad Jump",
      prospectVal: prospect.broad_jump_in,
      matchVals: matches.map((m) => m.broad),
      format: formatBroadJump,
      higherIsBetter: true,
    },
    {
      label: "Bench Press",
      prospectVal: prospect.bench_press ?? null,
      matchVals: matches.map((m) => m.bench),
      format: (v) => (v == null ? "—" : `${Math.round(v)} reps`),
      higherIsBetter: true,
    },
    {
      label: "3-Cone",
      prospectVal: prospect.three_cone,
      matchVals: matches.map((m) => m.cone),
      format: (v) => (v == null ? "—" : `${fmtDec(v, 2)}s`),
      higherIsBetter: false,
    },
    {
      label: "Shuttle",
      prospectVal: prospect.shuttle,
      matchVals: matches.map((m) => m.shuttle),
      format: (v) => (v == null ? "—" : `${fmtDec(v, 2)}s`),
      higherIsBetter: false,
    },
  ];
  const rows = allRows.filter((row) => {
    const allVals = [row.prospectVal ?? null, ...row.matchVals];
    return allVals.filter((v) => v != null).length >= 2;
  });

  return (
    <div className="space-y-6">
      {/* Section label */}
      <div
        className="text-[11px] uppercase tracking-widest font-semibold"
        style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
      >
        Historical Combine Comparisons
      </div>

      {/* Player cards */}
      <div
        className="grid gap-3"
        style={{ gridTemplateColumns: `repeat(${1 + matches.length}, 1fr)` }}
      >
        {/* Current prospect */}
        <div
          className="rounded-lg p-4 text-center"
          style={{
            background: alpha(posColor, 7),
            border: `2px solid ${alpha(posColor, 25)}`,
          }}
        >
          <div
            className="text-[11px] uppercase tracking-widest mb-1.5"
            style={{ color: posColor, letterSpacing: "0.1em" }}
          >
            {prospect.draft_year} Draft
          </div>
          <div
            className="text-sm font-bold leading-tight"
            style={{ color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)" }}
          >
            {prospect.name}
          </div>
          <div className="text-[11px] mt-1" style={{ color: "var(--text3)" }}>
            {prospect.position} · {prospect.school}
          </div>
          {prospect.overall_rank && (
            <div
              className="text-[11px] mt-1.5 font-semibold"
              style={{ color: posColor }}
            >
              #{prospect.overall_rank} Overall
            </div>
          )}
        </div>

        {/* Historical matches */}
        {matches.map((match, i) => (
          <div
            key={i}
            className="rounded-lg p-4 text-center"
            style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
          >
            <div
              className="text-[11px] uppercase tracking-widest mb-1.5"
              style={{ color: "var(--text3)", letterSpacing: "0.1em" }}
            >
              {match.year} Draft
            </div>
            <div
              className="text-sm font-bold leading-tight"
              style={{ color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)" }}
            >
              {match.name}
            </div>
            <div className="text-[11px] mt-1" style={{ color: "var(--text3)" }}>
              {match.pos} · {match.school}
            </div>
            <div
              className="inline-block text-[11px] mt-1.5 px-2 py-0.5 rounded font-semibold"
              style={{
                background: "rgba(0,200,100,0.1)",
                border: "1px solid rgba(0,200,100,0.25)",
                color: "#00c864",
              }}
            >
              {(match.similarity * 100).toFixed(0)}% Match
            </div>
          </div>
        ))}
      </div>

      {/* Measurables table */}
      {rows.length > 0 && (
        <div
          className="rounded-lg overflow-hidden"
          style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
        >
          <div
            className="px-5 py-3 border-b"
            style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
          >
            <span
              className="text-[11px] uppercase tracking-widest font-semibold"
              style={{ color: posColor, letterSpacing: "0.12em" }}
            >
              Measurables
            </span>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                <th
                  style={{
                    padding: "8px 20px",
                    textAlign: "left",
                    fontSize: 11,
                    fontWeight: 600,
                    color: "var(--text3)",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    width: "30%",
                  }}
                >
                  Metric
                </th>
                {/* Prospect header */}
                <th
                  style={{
                    padding: "8px 16px",
                    textAlign: "center",
                    fontSize: 11,
                    fontWeight: 600,
                    color: posColor,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {prospect.name.split(" ").at(-1)}
                </th>
                {/* Match headers */}
                {matches.map((m, i) => (
                  <th
                    key={i}
                    style={{
                      padding: "8px 16px",
                      textAlign: "center",
                      fontSize: 11,
                      fontWeight: 600,
                      color: "var(--text3)",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {m.name.split(" ").at(-1)} &apos;{String(m.year).slice(-2)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => {
                const allVals = [row.prospectVal ?? null, ...row.matchVals];
                const numericVals = allVals.map((v) => (v != null ? Number(v) : null));
                const validNums = numericVals.filter((v): v is number => v != null);

                let winnerIdx = -1;
                if (validNums.length >= 2) {
                  const best = row.higherIsBetter
                    ? Math.max(...validNums)
                    : Math.min(...validNums);
                  winnerIdx = numericVals.findIndex((v) => v === best);
                }

                return (
                  <tr
                    key={row.label}
                    style={{
                      borderBottom: "1px solid var(--border)",
                      background:
                        ri % 2 === 0 ? "transparent" : "var(--tint)",
                    }}
                  >
                    <td
                      style={{
                        padding: "9px 20px",
                        fontSize: 11,
                        color: "var(--text2)",
                        fontWeight: 500,
                      }}
                    >
                      {row.label}
                    </td>
                    {allVals.map((val, vi) => {
                      const isWinner = winnerIdx === vi;
                      return (
                        <td
                          key={vi}
                          style={{
                            padding: "9px 16px",
                            textAlign: "center",
                            fontSize: 12,
                            fontFamily: "var(--font-space-mono, monospace)",
                            fontWeight: isWinner ? 700 : 400,
                            color: isWinner
                              ? "#00c864"
                              : vi === 0
                              ? "var(--text)"
                              : "var(--text2)",
                            background: isWinner
                              ? "rgba(0,200,100,0.08)"
                              : "transparent",
                          }}
                        >
                          {row.format(val)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
