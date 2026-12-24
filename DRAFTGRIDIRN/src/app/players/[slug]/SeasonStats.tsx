import type { Position } from "@/types";
import styles from "@/styles/profile.module.css";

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
  return n % 1 === 0 ? n.toLocaleString("en-US") : n.toFixed(1);
}

function hasAnyData(rows: StatEntry[], cols: ColConfig[]): boolean {
  return rows.some((row) =>
    cols.some((col) => {
      const v = row[col.key];
      return v !== null && v !== undefined && v !== 0;
    })
  );
}

/** One table per kind of stat, a row for each season. Null when there is nothing to show. */
export default function SeasonStats({ stats, position }: { stats: PlayerStats | null; position: Position }) {
  if (!stats) return null;
  const rows = Object.entries(stats.statsByYear)
    .filter(([, line]) => !line.note)
    .sort(([a], [b]) => Number(b) - Number(a));
  const transferred = new Set(rows.map(([, line]) => line.team).filter(Boolean)).size > 1;
  const groups = getPositionGroups(position).filter(({ cols }) => hasAnyData(rows.map(([, line]) => line), cols));

  return groups.map(({ label, cols }) => (
    <div key={label} className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">{label}</th>
            {cols.map((col) => <th key={col.key} scope="col">{col.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([year, line]) => (
            <tr key={year}>
              <th scope="row">{year}{transferred && <small>{line.team}</small>}</th>
              {cols.map((col) => <td key={col.key} className={col.highlight ? styles.key : undefined}>{fmt(line[col.key], col)}</td>)}
            </tr>
          ))}
          {rows.length > 1 && (
            <tr className={styles.total}>
              <th scope="row">Career</th>
              {cols.map((col) => <td key={col.key} className={col.highlight ? styles.key : undefined}>{fmt(stats.career[col.key], col)}</td>)}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  ));
}
