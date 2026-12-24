import { formatBroadJump, formatForty, formatHeight } from "@/lib/utils";
import type { Prospect } from "@/types";
import styles from "@/styles/profile.module.css";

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

type Row = [label: string, own: number | null | undefined, past: keyof HistoricalMatch, show: (value: number) => string];

const seconds = (v: number) => formatForty(v);

/** The player's combine results next to the past results most like them. */
export default function PastDraftComparisons({ prospect: p, matches }: { prospect: Prospect; matches: HistoricalMatch[] }) {
  const all: Row[] = [
    ["Height", p.height_in, "ht", formatHeight],
    ["Weight", p.weight_lbs, "wt", (v) => `${Math.round(v)} lbs`],
    ["40-yard dash", p.forty_time, "forty", seconds],
    ["Vertical", p.vertical_in, "vertical", (v) => `${v}"`],
    ["Broad jump", p.broad_jump_in, "broad", formatBroadJump],
    ["Bench press", p.bench_press, "bench", (v) => `${v} reps`],
    ["3-cone", p.three_cone, "cone", seconds],
    ["Shuttle", p.shuttle, "shuttle", seconds],
  ];
  const rows = all.filter(([, own]) => own);

  return (
    <div className={styles.scroll}>
      <table className={`${styles.table} ${styles.matches}`}>
        <thead>
          <tr>
            <td />
            <th scope="col">{p.name}<small>{p.draft_year}, {p.school}</small></th>
            {matches.map((m) => (
              <th key={`${m.name}${m.year}`} scope="col">
                {m.name}<small>{m.year}, {m.school}</small><small>{Math.round(m.similarity * 100)}% match</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, own, past, show]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td className={styles.key}>{show(own!)}</td>
              {matches.map((m) => <td key={`${m.name}${m.year}`}>{m[past] ? show(Number(m[past])) : "–"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
