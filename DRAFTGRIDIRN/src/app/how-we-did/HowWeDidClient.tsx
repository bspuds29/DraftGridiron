"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import shared from "@/app/analytics/analytics.module.css";
import Headshot from "@/components/ui/Headshot";
import { TeamLogo } from "@/components/ui/Logos";
import type { BoardCheck, Checked } from "@/lib/board-check";
import { TEAM_NAMES } from "@/lib/teams";
import styles from "./how-we-did.module.css";

interface Props {
  year: number;
  /** Players counted as the top of the board. */
  total: number;
  /** Picks in a round. */
  round: number;
  check: BoardCheck;
}

const LAST_PICK = 260;
const TOPS = [10, 32, 50, 100] as const;
type Year = BoardCheck["years"][number];
const hits = (y: Year, top: (typeof TOPS)[number]) => y[`top${top}`];

const gap = (p: Checked) =>
  p.pick === p.rank ? "Exactly right" : `${Math.abs(p.pick - p.rank)} ${p.pick > p.rank ? "later" : "earlier"}`;

function Player({ player: p, detail, children }: { player: Checked; detail: string; children?: React.ReactNode }) {
  return (
    <Link href={`/players/${p.slug}`} prefetch={false} className={shared.player}>
      <Headshot prospect={p} photo={p.photo} size={48} />
      <span className={shared.who}>
        <span className={shared.name}>{p.name}</span>
        <span className={shared.meta}>{detail}</span>
      </span>
      {children}
    </Link>
  );
}

/** Our rank across, the real pick down. On the line means we had it exactly right. */
function PickChart({ players, total, round }: { players: Checked[]; total: number; round: number }) {
  const plot = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState(() => players.reduce((a, b) => (Math.abs(b.pick - b.rank) > Math.abs(a.pick - a.rank) ? b : a)));
  const x = (rank: number) => ((rank - 1) / (total - 1)) * 100;
  const y = (pick: number) => ((pick - 1) / (LAST_PICK - 1)) * 100;

  /** Fingers are bigger than the dots, so the nearest one is chosen. */
  const choose = (e: React.PointerEvent) => {
    const box = plot.current!.getBoundingClientRect();
    const distance = (p: Checked) => Math.hypot(
      e.clientX - box.left - (x(p.rank) / 100) * box.width,
      e.clientY - box.top - (y(p.pick) / 100) * box.height,
    );
    const nearest = players.reduce((a, b) => (distance(b) < distance(a) ? b : a));
    if (distance(nearest) < 40) setChosen(nearest);
  };

  return (
    <div>
      <ul className={shared.key} aria-hidden="true">
        <li><i className={styles.dot} /> Within a round of our rank</li>
        <li><i className={`${styles.dot} ${styles.far}`} /> Further off</li>
      </ul>
      <div className={styles.chart} aria-hidden="true">
        <span className={styles.yTitle}>Real pick</span>
        <div className={styles.ticks}>
          {[1, 50, 100, 150, 200, 250].map((pick) => <i key={pick} style={{ top: `${y(pick)}%` }}>{pick}</i>)}
        </div>
        <div ref={plot} className={styles.plot} onPointerMove={(e) => { if (e.pointerType === "mouse") choose(e); }} onPointerDown={choose}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <polygon points={`0,0 0,${y(1 + round)} 100,${y(total + round)} 100,${y(total - round)} ${x(1 + round)},0`} fill="var(--tint)" />
            <line x1="0" y1="0" x2="100" y2={y(total)} stroke="var(--text3)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
          {players.map((p) => (
            <i
              key={p.id}
              className={`${styles.dot} ${Math.abs(p.pick - p.rank) > round ? styles.far : ""} ${p === chosen ? styles.chosen : ""}`}
              style={{ left: `${x(p.rank)}%`, top: `${y(p.pick)}%` }}
            />
          ))}
        </div>
        <div className={styles.xTicks}>
          {[1, 25, 50, 75, 100].map((rank) => <i key={rank} style={{ left: `${x(rank)}%` }}>{rank}</i>)}
        </div>
        <span className={styles.xTitle}>Our rank</span>
      </div>
      <div className={styles.readout}>
        <Player player={chosen} detail={`#${chosen.rank} for us, pick ${chosen.pick} by the ${TEAM_NAMES[chosen.team]}`}>
          <span className={shared.value}>{gap(chosen)}</span>
        </Player>
      </div>
    </div>
  );
}

function Misses({ title, players }: { title: string; players: Checked[] }) {
  return (
    <div>
      <h3 className={styles.listTitle}>{title}</h3>
      <ol>
        {players.map((p) => (
          <li key={p.id}>
            <Player player={p} detail={`#${p.rank} for us, pick ${p.pick}`}><span className={shared.value}>{gap(p)}</span></Player>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Years({ years, year }: { years: Year[]; year: number }) {
  const [top, setTop] = useState<(typeof TOPS)[number]>(100);
  return (
    <>
      <div className={shared.picker} role="group" aria-label="How much of the board">
        {TOPS.map((n) => <button key={n} type="button" aria-pressed={n === top} onClick={() => setTop(n)}>Top {n}</button>)}
      </div>
      <p className={styles.caption}>Players in the top {top} who went in the first {top} picks</p>
      <ul className={styles.years}>
        {[...years].reverse().map((y) => (
          <li key={y.year} className={y.year === year ? styles.ours : undefined}>
            <span className={shared.label}>{y.year}</span>
            <span className={shared.track} aria-hidden="true"><i className={shared.fill} style={{ width: `${(hits(y, top) / top) * 100}%` }} /></span>
            <b>{hits(y, top)}</b>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function HowWeDidClient({ year, total, round, check }: Props) {
  const [all, setAll] = useState(false);
  const { top, years, positions, demand, close, tooHigh, tooLow } = check;
  const ours = years.find((y) => y.year === year)!;
  const past = years.filter((y) => y.year !== year);
  const usual = (n: (typeof TOPS)[number]) => past.reduce((sum, y) => sum + hits(y, n), 0) / past.length;
  const best = positions[0];
  const worst = positions[positions.length - 1];
  const wanted = demand.find((d) => d.theirs > d.ours)!;

  return (
    <div className={shared.page}>
      <div className={shared.top}>
        <h1>How good was our {year} board?</h1>
        <p>Strong in the top 50, weaker after it. This is our board from April, before the draft, next to the real picks.</p>
      </div>

      <dl className={styles.counts}>
        {TOPS.map((n) => (
          <div key={n}>
            <dt>of our top {n} went in the first {n} picks<span>Usually {Math.round(usual(n))}</span></dt>
            <dd>{hits(ours, n)}</dd>
          </div>
        ))}
      </dl>

      <section className={shared.question}>
        <div className={shared.answer}>
          <h2>Where did our top {total} go?</h2>
          <p className={shared.big}>{close} went within a round of our rank</p>
          <div className={shared.text}>
            <p>That is the shaded part: {round} picks either way. On the line means we had the player exactly right, and below it means they went later than we thought.</p>
            {check.undrafted === 0 && <p>Every one of our top {total} was drafted.</p>}
            <p className={shared.note}>Pick a dot to see who it is.</p>
          </div>
        </div>
        <div className={shared.proof}><PickChart players={top} total={total} round={round} /></div>
      </section>

      <section className={shared.question}>
        <div className={shared.answer}>
          <h2>Who did we get most wrong?</h2>
          <p className={shared.big}>{tooHigh[0].name} and {tooLow[0].name}</p>
          <div className={shared.text}>
            <p>We had {tooHigh[0].name} at #{tooHigh[0].rank}. The {TEAM_NAMES[tooHigh[0].team]} took them at pick {tooHigh[0].pick}.</p>
            <p>We had {tooLow[0].name} at #{tooLow[0].rank}. The {TEAM_NAMES[tooLow[0].team]} took them at pick {tooLow[0].pick}.</p>
          </div>
        </div>
        <div className={`${shared.proof} ${styles.lists}`}>
          <Misses title="We had them too high" players={tooHigh} />
          <Misses title="We had them too low" players={tooLow} />
        </div>
      </section>

      <section className={shared.question}>
        <div className={shared.answer}>
          <h2>Which positions did we know best?</h2>
          <p className={shared.big}>{best.name[0].toUpperCase() + best.name.slice(1)}</p>
          <div className={shared.text}>
            <p>Half of them went within {Math.ceil(best.miss)} picks of our rank. We were furthest off on {worst.name}.</p>
            <p>Teams also liked {wanted.name} more than we did. We had {wanted.ours} in the top {total}, and {wanted.theirs} went in the first {total} picks.</p>
          </div>
        </div>
        <div className={shared.proof}>
          <p className={styles.caption}>Typical miss in picks, so shorter is better</p>
          <ul className={styles.misses}>
            {positions.map((p) => (
              <li key={p.position}>
                <span className={shared.label}>{p.name[0].toUpperCase() + p.name.slice(1)}</span>
                <span className={shared.track} aria-hidden="true"><i className={shared.fill} style={{ width: `${(p.miss / worst.miss) * 100}%` }} /></span>
                <b>{Math.round(p.miss)}</b>
              </li>
            ))}
          </ul>
          <p className={`${shared.note} ${styles.under}`}>Half the players at a position missed by less than this, and half by more. Positions with fewer than 8 players in our top {total} are left out.</p>
        </div>
      </section>

      <section className={shared.question}>
        <div className={shared.answer}>
          <h2>Was that a good year?</h2>
          <p className={shared.big}>For the top 50, yes</p>
          <div className={shared.text}>
            <p>{ours.top50} of our top 50 went in the first 50 picks, tied with 2016 for the best of these years. But only {ours.top100} of our top 100 went in the first 100, the lowest.</p>
            <p>So trust the top of a board more than the rest of it, ours included.</p>
            <p className={shared.note}>Earlier years are the consensus boards on our <Link href="/redraft">Redraft page</Link>. Their picks come from nflverse.</p>
          </div>
        </div>
        <div className={shared.proof}><Years years={years} year={year} /></div>
      </section>

      <section className={styles.all}>
        <h2>Our whole top {total}</h2>
        <p className={styles.caption}>This compares us with what teams did on draft night. It doesn&apos;t say how good the players turned out to be.</p>
        <ol>
          {(all ? top : top.slice(0, round)).map((p) => (
            <li key={p.id}>
              <b>{p.rank}</b>
              <Player player={p} detail={`${p.position}, ${p.school}`}>
                <span className={styles.result}><span>Pick {p.pick}</span><span>{gap(p)}</span></span>
                <TeamLogo abbr={p.team} size={36} />
              </Player>
            </li>
          ))}
        </ol>
        {!all && <button type="button" className={styles.more} onClick={() => setAll(true)}>Show all {total}</button>}
      </section>
    </div>
  );
}
