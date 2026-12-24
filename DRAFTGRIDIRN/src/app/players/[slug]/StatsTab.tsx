"use client";

import type { Position } from "@/types";
import { alpha, getPositionColor } from "@/lib/utils";

interface StatsTabProps {
  stats: PlayerStats | null;
  position: Position;
  name: string;
}

type StatEntry = Record<string, number | null | string>;

export interface PlayerStats {
  statsByYear: Record<string, StatEntry>;
  career: StatEntry;
  mostRecentYear: number;
}

interface ColConfig {
  key: string;
  label: string;
  format?: (v: number) => string;
  highlight?: boolean;
}

// ── Position column configs ───────────────────────────────────────────

const QB_PASS: ColConfig[] = [
  { key: "completions", label: "CMP" },
  { key: "attempts", label: "ATT" },
  { key: "pct", label: "PCT", format: (v) => `${(v * 100).toFixed(1)}%` },
  { key: "yards", label: "YDS", highlight: true },
  { key: "tds", label: "TD", highlight: true },
  { key: "ints", label: "INT" },
  { key: "ypa", label: "YPA", format: (v) => v.toFixed(1) },
];

const QB_RUSH: ColConfig[] = [
  { key: "rush_att", label: "CAR" },
  { key: "rush_yds", label: "YDS", highlight: true },
  { key: "rush_tds", label: "TD" },
];

const RB_RUSH: ColConfig[] = [
  { key: "carries", label: "CAR" },
  { key: "rush_yds", label: "YDS", highlight: true },
  { key: "rush_avg", label: "AVG", format: (v) => v.toFixed(1) },
  { key: "rush_tds", label: "TD", highlight: true },
  { key: "long", label: "LONG" },
];

const RB_REC: ColConfig[] = [
  { key: "receptions", label: "REC" },
  { key: "rec_yds", label: "YDS" },
  { key: "rec_tds", label: "TD" },
];

const WR_TE_REC: ColConfig[] = [
  { key: "receptions", label: "REC", highlight: true },
  { key: "rec_yds", label: "YDS", highlight: true },
  { key: "rec_avg", label: "AVG", format: (v) => v.toFixed(1) },
  { key: "rec_tds", label: "TD", highlight: true },
  { key: "long", label: "LONG" },
];

const DEF: ColConfig[] = [
  { key: "tackles", label: "TKL", highlight: true },
  { key: "solo", label: "SOLO" },
  { key: "tfl", label: "TFL", highlight: true, format: (v) => v.toFixed(1) },
  { key: "sacks", label: "SACKS", highlight: true, format: (v) => v.toFixed(1) },
  { key: "ints", label: "INT" },
  { key: "pbu", label: "PBU" },
  { key: "qb_hurries", label: "QBH" },
];

const K_COLS: ColConfig[] = [
  { key: "fgm", label: "FGM", highlight: true },
  { key: "fga", label: "FGA" },
  { key: "fg_pct", label: "FG%", format: (v) => `${(v * 100).toFixed(1)}%`, highlight: true },
  { key: "long", label: "LONG" },
  { key: "xpm", label: "XPM" },
  { key: "xpa", label: "XPA" },
];

const P_COLS: ColConfig[] = [
  { key: "punts", label: "PUNTS", highlight: true },
  { key: "yds", label: "YDS", highlight: true },
  { key: "avg", label: "AVG", format: (v) => v.toFixed(1), highlight: true },
  { key: "long", label: "LONG" },
  { key: "inside_20", label: "IN20" },
  { key: "touchbacks", label: "TB" },
];

// ── Helpers ───────────────────────────────────────────────────────────

function getPositionGroups(pos: Position): { label: string; cols: ColConfig[] }[] {
  switch (pos) {
    case "QB":
      return [
        { label: "Passing", cols: QB_PASS },
        { label: "Rushing", cols: QB_RUSH },
      ];
    case "RB":
      return [
        { label: "Rushing", cols: RB_RUSH },
        { label: "Receiving", cols: RB_REC },
      ];
    case "WR":
    case "TE":
      return [{ label: "Receiving", cols: WR_TE_REC }];
    case "EDGE":
    case "DL":
    case "LB":
    case "CB":
    case "S":
      return [{ label: "Defense", cols: DEF }];
    case "K":
      return [{ label: "Kicking", cols: K_COLS }];
    case "P":
      return [{ label: "Punting", cols: P_COLS }];
    default:
      return [];
  }
}

function fmt(val: number | null | string | undefined, col: ColConfig): string {
  if (val === null || val === undefined) return "—";
  const n = Number(val);
  if (isNaN(n)) return "—";
  if (col.format) return col.format(n);
  return n % 1 === 0 ? String(n) : n.toFixed(1);
}

function hasAnyData(rows: StatEntry[], cols: ColConfig[]): boolean {
  return rows.some((row) =>
    cols.some((col) => {
      const v = row[col.key];
      return v !== null && v !== undefined && v !== 0;
    })
  );
}

// ── Stat table component ──────────────────────────────────────────────

function StatTable({
  label,
  cols,
  yearRows,
  career,
  posColor,
}: {
  label: string;
  cols: ColConfig[];
  yearRows: { year: string; data: StatEntry }[];
  career: StatEntry;
  posColor: string;
}) {
  const allRows = yearRows.map((r) => r.data);
  const transferred = new Set(allRows.map((r) => r.team).filter(Boolean)).size > 1;
  if (!hasAnyData([...allRows, career], cols)) return null;

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
    >
      {/* Table label */}
      <div
        className="px-5 py-3 border-b"
        style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
      >
        <span
          className="text-[11px] uppercase tracking-widest font-semibold"
          style={{ color: posColor, letterSpacing: "0.12em" }}
        >
          {label}
        </span>
      </div>

      <div className="overflow-x-auto">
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
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Year
            </th>
            {cols.map((col) => (
              <th
                key={col.key}
                style={{
                  padding: "8px 16px",
                  textAlign: "right",
                  fontSize: 11,
                  fontWeight: 600,
                  color: col.highlight ? "var(--text2)" : "var(--text3)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {yearRows.map(({ year, data }, i) => (
            <tr
              key={year}
              style={{
                borderBottom: "1px solid var(--border)",
                background: i % 2 === 0 ? "transparent" : "var(--tint)",
              }}
            >
              <td
                style={{
                  padding: "9px 20px",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--text2)",
                  fontFamily: "var(--font-space-mono, monospace)",
                }}
              >
                {year}
                {transferred && (
                  <span className="block text-[11px] font-normal" style={{ color: "var(--text3)", fontFamily: "var(--font-barlow, sans-serif)" }}>
                    {data.team}
                  </span>
                )}
              </td>
              {cols.map((col) => (
                <td
                  key={col.key}
                  style={{
                    padding: "9px 16px",
                    textAlign: "right",
                    fontSize: 12,
                    color: col.highlight ? "var(--text)" : "var(--text2)",
                    fontFamily: "var(--font-space-mono, monospace)",
                    fontWeight: col.highlight ? 600 : 400,
                  }}
                >
                  {fmt(data[col.key], col)}
                </td>
              ))}
            </tr>
          ))}

          {/* Career row */}
          {yearRows.length > 1 && (
            <tr
              style={{
                background: alpha(posColor, 6),
                borderTop: `1px solid ${alpha(posColor, 19)}`,
              }}
            >
              <td
                style={{
                  padding: "9px 20px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: posColor,
                  fontFamily: "var(--font-space-mono, monospace)",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Career
              </td>
              {cols.map((col) => (
                <td
                  key={col.key}
                  style={{
                    padding: "9px 16px",
                    textAlign: "right",
                    fontSize: 12,
                    color: col.highlight ? posColor : "var(--text2)",
                    fontFamily: "var(--font-space-mono, monospace)",
                    fontWeight: col.highlight ? 700 : 500,
                  }}
                >
                  {fmt(career[col.key], col)}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────

export default function StatsTab({ stats, position, name }: StatsTabProps) {
  const posColor = getPositionColor(position).color;
  const groups = getPositionGroups(position);

  // OL positions — no stats tracked
  if (position === "OT" || position === "IOL" || position === "LS") {
    return (
      <div
        className="rounded-lg p-8 text-center"
        style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
      >
        <div className="text-3xl mb-3" style={{ color: "var(--border2)" }}>
          ◈
        </div>
        <p
          className="text-sm uppercase tracking-widest"
          style={{ color: "var(--text3)", letterSpacing: "0.1em" }}
        >
          Offensive Line Stats
        </p>
        <p className="text-xs mt-2" style={{ color: "var(--text3)" }}>
          Individual stats are not kept for offensive linemen
        </p>
      </div>
    );
  }

  if (!stats) {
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
          No Stats Available
        </p>
        <p className="text-xs mt-2" style={{ color: "var(--text3)" }}>
          Collegiate stats could not be matched for {name}
        </p>
      </div>
    );
  }

  const { statsByYear, career } = stats;

  // Sort years ascending, filter out OL placeholder rows
  const yearRows = Object.entries(statsByYear)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([year, data]) => ({ year, data }))
    .filter(({ data }) => !data.note);

  if (yearRows.length === 0) {
    return (
      <div
        className="rounded-lg p-8 text-center"
        style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
      >
        <div className="text-3xl mb-3" style={{ color: "var(--border2)" }}>◈</div>
        <p className="text-sm uppercase tracking-widest" style={{ color: "var(--text3)" }}>
          No Stats Available
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div
          className="text-[11px] uppercase tracking-widest font-semibold"
          style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
        >
          Collegiate Stats
        </div>
        <div
          className="text-[11px] px-2 py-0.5 rounded"
          style={{
            background: alpha(posColor, 8),
            border: `1px solid ${alpha(posColor, 19)}`,
            color: posColor,
            letterSpacing: "0.06em",
          }}
        >
          {yearRows.length} Season{yearRows.length !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Stat tables */}
      {groups.map(({ label, cols }) => (
        <StatTable
          key={label}
          label={label}
          cols={cols}
          yearRows={yearRows}
          career={career}
          posColor={posColor}
        />
      ))}
    </div>
  );
}
