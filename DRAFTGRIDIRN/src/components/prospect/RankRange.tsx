import type { Spread } from "@/lib/board-trends";
import styles from "./rank-range.module.css";

const boardNames = (names: string[]) => (names.length > 1 ? `${names[0]} and ${names.length - 1} more` : names[0]);

/**
 * From a player's best rank on any board to the worst, with our rank marked. `end` is the rank at the
 * right edge: the same for every player in a list, or left out to stop at the worst rank. */
export default function RankRange({ rank, spread, end }: { rank: number; spread: Spread; end?: number }) {
  const { high, highOn, low, lowOn } = spread;
  const at = (r: number) => `${((r - 1) / ((end ?? low) - 1)) * 100}%`;
  return (
    <span className={styles.range}>
      <span className={styles.track} aria-hidden="true">
        <i className={styles.span} style={{ left: at(high), right: `calc(100% - ${at(low)})` }} />
        <i className={styles.dot} style={{ left: at(high) }} />
        <i className={styles.dot} style={{ left: at(low) }} />
        <i className={styles.ours} style={{ left: at(rank) }} />
      </span>
      <span className={styles.ends}>
        <span style={end ? undefined : { marginLeft: `min(${at(high)}, 45%)` }}><b>#{high}</b> {boardNames(highOn)}</span>
        <span><b>#{low}</b> {boardNames(lowOn)}</span>
      </span>
    </span>
  );
}

/** Explains the marks. */
export function RankRangeKey() {
  return (
    <ul className={styles.key} aria-hidden="true">
      <li><i className={styles.dot} /> Best and worst rank</li>
      <li><i className={styles.ours} /> Our board</li>
    </ul>
  );
}
