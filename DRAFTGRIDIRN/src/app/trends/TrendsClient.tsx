"use client";

import Link from "next/link";
import { useState } from "react";
import Headshot from "@/components/ui/Headshot";
import type { Movement, Spread } from "@/lib/board-trends";
import { BOARD_SOURCES, SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import { formatDay } from "@/lib/utils";
import type { Prospect } from "@/types";
import styles from "./trends.module.css";

const RANGES = [50, 100, 250, null] as const;
type Range = (typeof RANGES)[number];

/** Fewer boards than this is not much of a disagreement. */
const MIN_BOARDS = 4;
const MOVERS_SHOWN = 10;
const GAPS_SHOWN = 12;

interface Move { prospect: Prospect; before: number; spots: number }

function Player({ prospect: p, detail }: { prospect: Prospect; detail: string }) {
  return (
    <span className={styles.player}>
      <Headshot prospect={p} size={48} />
      <span className={styles.who}>
        <span className={styles.name}>{p.name}</span>
        <span className={styles.meta}>{detail}</span>
      </span>
    </span>
  );
}

function MoverList({ title, moves, empty }: { title: string; moves: Move[]; empty: string }) {
  const [all, setAll] = useState(false);
  return (
    <div>
      <h3>{title}</h3>
      {moves.length === 0 && <p className={styles.note}>{empty}</p>}
      <ol>
        {moves.slice(0, all ? undefined : MOVERS_SHOWN).map(({ prospect: p, before, spots }) => (
          <li key={p.id}>
            <Link href={`/players/${p.slug}`} prefetch={false} className={styles.mover}>
              <Player prospect={p} detail={`${p.position}, ${p.school}`} />
              <span className={styles.change}>#{before} to #{p.overall_rank}</span>
              <span className={styles.spots}>
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" className={spots > 0 ? styles.up : styles.down}>
                  <path d={spots > 0 ? "M6 1l5 9H1z" : "M6 11L1 2h10z"} fill="currentColor" />
                </svg>
                <span className="sr-only">{spots > 0 ? "up" : "down"}</span> {Math.abs(spots)}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      {moves.length > MOVERS_SHOWN && (
        <button type="button" className={styles.more} aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `See all ${moves.length}`}
        </button>
      )}
    </div>
  );
}

function Movers({ movement, range }: { movement: Movement | null; range: Range }) {
  if (!movement) {
    return (
      <section>
        <h2>Risers and fallers</h2>
        <p className={styles.note}>
          Tracking has started, but there is nothing to compare yet. Movement shows up after the next board update.
          The board is checked every Tuesday, and every day from February 20 through the end of April.
        </p>
      </section>
    );
  }
  const inRange = (rank: number) => !range || rank <= range;
  const moves = SEED_PROSPECTS.flatMap((prospect): Move[] => {
    const before = movement.before[prospect.id];
    if (!before || before === prospect.overall_rank || !(inRange(before) || inRange(prospect.overall_rank))) return [];
    return [{ prospect, before, spots: before - prospect.overall_rank }];
  });
  const arrivals = SEED_PROSPECTS.filter((p) => !movement.before[p.id] && inRange(p.overall_rank));
  const group = range ? `the top ${range}` : "the class";
  return (
    <section>
      <h2>Risers and fallers</h2>
      <p className={styles.note}>
        Spots gained or lost from {formatDay(movement.from)} to {formatDay(movement.to)}.
        {range && ` Counts anyone who was in the top ${range} on either date.`}
      </p>
      <div className={styles.columns} key={range}>
        <MoverList title="Risers" moves={moves.filter((m) => m.spots > 0).sort((a, b) => b.spots - a.spots)} empty={`No one in ${group} moved up.`} />
        <MoverList title="Fallers" moves={moves.filter((m) => m.spots < 0).sort((a, b) => a.spots - b.spots)} empty={`No one in ${group} moved down.`} />
      </div>
      {arrivals.length > 0 && (
        <p className={styles.note}>
          New to the board:{" "}
          {arrivals.slice(0, 12).map((p, i) => (
            <span key={p.id}>{i > 0 && ", "}<Link href={`/players/${p.slug}`} prefetch={false}>{p.name}</Link> (#{p.overall_rank})</span>
          ))}
          {arrivals.length > 12 && ` and ${arrivals.length - 12} more`}.
        </p>
      )}
    </section>
  );
}

const boardNames = (names: string[]) => (names.length > 1 ? `${names[0]} and ${names.length - 1} more` : names[0]);

function Disagreements({ spread, range }: { spread: Record<string, Spread>; range: Range }) {
  const [all, setAll] = useState(false);
  const rows = SEED_PROSPECTS
    .filter((p) => (!range || p.overall_rank <= range) && (p.boards ?? 0) >= MIN_BOARDS && spread[p.id])
    .map((prospect) => ({ prospect, ...spread[prospect.id] }))
    .sort((a, b) => (b.low - b.high) - (a.low - a.high))
    .slice(0, all ? 40 : GAPS_SHOWN);
  const end = Math.max(...rows.map((r) => r.low), 2);
  const at = (rank: number) => `${((rank - 1) / (end - 1)) * 100}%`;

  return (
    <section>
      <h2>Where the boards disagree</h2>
      <p className={styles.note}>
        The biggest gaps between a player&apos;s best and worst rank, among players on at least {MIN_BOARDS} of
        our {BOARD_SOURCES.boards} boards.
      </p>
      <ul className={styles.key} aria-hidden="true">
        <li><i className={styles.dot} /> Best and worst rank</li>
        <li><i className={styles.ours} /> Our board</li>
      </ul>
      <ol>
        {rows.map(({ prospect: p, high, highOn, low, lowOn }) => (
          <li key={p.id}>
            <Link href={`/players/${p.slug}`} prefetch={false} className={styles.gap}>
              <Player prospect={p} detail={`${p.position}, ${p.school}, on ${p.boards} boards`} />
              <span className={styles.range}>
                <span className={styles.track} aria-hidden="true">
                  <i className={styles.span} style={{ left: at(high), right: `calc(100% - ${at(low)})` }} />
                  <i className={styles.dot} style={{ left: at(high) }} />
                  <i className={styles.dot} style={{ left: at(low) }} />
                  <i className={styles.ours} style={{ left: at(p.overall_rank) }} />
                </span>
                <span className={styles.ends}>
                  <span><b>#{high}</b> {boardNames(highOn)}</span>
                  <span><b>#{low}</b> {boardNames(lowOn)}</span>
                </span>
              </span>
              <span className={styles.rank}><b>#{p.overall_rank}</b> our board</span>
            </Link>
          </li>
        ))}
      </ol>
      <button type="button" className={styles.more} aria-expanded={all} onClick={() => setAll(!all)}>
        {all ? "Show fewer" : "Show more"}
      </button>
    </section>
  );
}

export default function TrendsPage({ movement, spread }: { movement: Movement | null; spread: Record<string, Spread> }) {
  const [range, setRange] = useState<Range>(100);
  const movers = <Movers key="movers" movement={movement} range={range} />;
  const gaps = <Disagreements key="gaps" spread={spread} range={range} />;
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <h1>{DRAFT_YEAR} Board Trends</h1>
          <p>Who is moving, and who the boards can&apos;t agree on.</p>
        </div>
        <div className="segmented" role="group" aria-label="Which players to show">
          {RANGES.map((r) => (
            <button key={r ?? "all"} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>
              {r ? `Top ${r}` : "Everyone"}
            </button>
          ))}
        </div>
      </div>
      {/* Whichever has something to show goes first. */}
      {movement ? [movers, gaps] : [gaps, movers]}
    </div>
  );
}
