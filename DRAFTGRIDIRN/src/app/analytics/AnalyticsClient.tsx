"use client";

import Link from "next/link";
import { useState } from "react";
import Headshot from "@/components/ui/Headshot";
import { CollegeLogo, TeamLogo } from "@/components/ui/Logos";
import type { Depth, DrillBoard, DropOff, LeaderBoard, Recruits, Shortage } from "@/lib/analytics";
import { resizedPhoto } from "@/lib/headshots";
import { DRAFT_YEAR } from "@/lib/site";
import type { Prospect } from "@/types";
import styles from "./analytics.module.css";

interface Props {
  /** Players counted as the top of the class. */
  top: number;
  season: number;
  past: { from: number; to: number };
  undecided: boolean;
  depth: Depth[];
  dropOffs: DropOff[];
  shortages: Shortage[];
  leaderBoards: LeaderBoard[];
  schools: { school: string; players: Prospect[] }[];
  recruits: Recruits;
  drillBoards: DrillBoard[];
  combineNote: string | null;
}

/** The question and its answer on one side, what the answer comes from on the other. */
function Question({ title, answer, text, children }: {
  title: string; answer?: string; text: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <section className={styles.question}>
      <div className={styles.answer}>
        <h2>{title}</h2>
        {answer && <p className={styles.big}>{answer}</p>}
        <div className={styles.text}>{text}</div>
      </div>
      {children && <div className={styles.proof}>{children}</div>}
    </section>
  );
}

function PlayerLink({ prospect: p, detail, children }: { prospect: Prospect; detail: string; children?: React.ReactNode }) {
  return (
    <Link href={`/players/${p.slug}`} prefetch={false} className={styles.player}>
      <Headshot prospect={p} size={48} />
      <span className={styles.who}>
        <span className={styles.name}>{p.name}</span>
        <span className={styles.meta}>{detail}</span>
      </span>
      {children}
    </Link>
  );
}

function Picker({ label, options, chosen, onChoose }: {
  label: string; options: string[]; chosen: number; onChoose: (i: number) => void;
}) {
  return (
    <div className={styles.picker} role="group" aria-label={label}>
      {options.map((option, i) => (
        <button key={option} type="button" aria-pressed={i === chosen} onClick={() => onChoose(i)}>{option}</button>
      ))}
    </div>
  );
}

function DepthChart({ depth, top, past }: Pick<Props, "depth" | "top" | "past">) {
  const end = Math.max(...depth.map((d) => Math.max(d.count, d.usual)));
  const width = (n: number) => `${(n / end) * 100}%`;
  return (
    <>
      <ul className={styles.key} aria-hidden="true">
        <li><i className={styles.swatch} /> This class</li>
        <li><i className={styles.usual} /> Usual number, {past.from} to {past.to}</li>
      </ul>
      <ul className={styles.bars}>
        {depth.map((d) => (
          <li key={d.position} title={`${d.name}: ${d.count} in the top ${top}, usually ${d.usual.toFixed(1)}`}>
            <span className={styles.label}>{d.name}</span>
            <span className={styles.track} aria-hidden="true">
              <i className={styles.fill} style={{ width: width(d.count) }} />
              <i className={styles.usual} style={{ left: width(d.usual) }} />
            </span>
            <span className={styles.count}><b>{d.count}</b> usually {Math.round(d.usual)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

const spots = (gap: NonNullable<DropOff["gap"]>) => gap.next.overall_rank - gap.after.overall_rank;

function DropOffChart({ dropOffs, top, first }: { dropOffs: DropOff[]; top: number; first: DropOff["position"] }) {
  const [open, setOpen] = useState<string | null>(first);
  const left = (rank: number) => `${((rank - 1) / (top - 1)) * 100}%`;
  return (
    <>
      <ul className={styles.key} aria-hidden="true">
        <li><i className={styles.dot} /> A player</li>
        <li><i className={styles.gap} /> Longest wait for the next one</li>
      </ul>
      <div className={styles.scale} aria-hidden="true">
        <span><i>#1</i><i style={{ left: left(33) }}>#33</i><i style={{ left: left(65) }}>#65</i><i>#{top}</i></span>
      </div>
      <ul>
        {dropOffs.map(({ position, name, players, gap }) => (
          <li key={position} className={styles.strip}>
            <button type="button" aria-expanded={open === position} onClick={() => setOpen(open === position ? null : position)}>
              <span className={styles.label}>{name}</span>
              <span className={styles.ranks} aria-hidden="true">
                {gap && <i className={styles.gap} style={{ left: left(gap.after.overall_rank), right: `calc(100% - ${left(gap.next.overall_rank)})` }} />}
                {players.map((p) => <i key={p.id} className={styles.dot} style={{ left: left(p.overall_rank) }} title={`#${p.overall_rank} ${p.name}`} />)}
              </span>
              <span className={styles.wait}>{gap ? `#${gap.after.overall_rank} to #${gap.next.overall_rank}` : "–"}</span>
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            </button>
            {open === position && (
              <ul className={styles.players}>
                {players.map((p) => <li key={p.id}><PlayerLink prospect={p} detail={`#${p.overall_rank}, ${p.school}`} /></li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function ShortageChart({ shortages, top }: Pick<Props, "shortages" | "top">) {
  const end = Math.max(...shortages.flatMap((s) => [s.teams.length, s.players]));
  const width = (n: number) => `${(n / end) * 100}%`;
  return (
    <>
      <ul className={styles.key} aria-hidden="true">
        <li><i className={`${styles.swatch} ${styles.teams}`} /> Teams that need one</li>
        <li><i className={styles.swatch} /> Players in the top {top}</li>
      </ul>
      <ul className={styles.pairs}>
        {shortages.map((s) => (
          <li key={s.position}>
            <span className={styles.label}>{s.name}</span>
            <span className={styles.pair}>
              <span><i className={`${styles.fill} ${styles.teams}`} style={{ width: width(s.teams.length) }} /><b>{s.teams.length}</b><span className="sr-only"> teams need one,</span></span>
              <span><i className={styles.fill} style={{ width: width(s.players) }} /><b>{s.players}</b><span className="sr-only"> players</span></span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function LeaderPanel({ board }: { board: LeaderBoard }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const { leaders: [{ prospect: best, value }, ...others], unit, photo, school, tied } = board;
  return (
    <div className={styles.leaders}>
      <Link
        href={`/players/${best.slug}`}
        prefetch={false}
        className={`${styles.best} ${school?.light ? styles.light : ""}`}
        style={school ? { background: school.color } : undefined}
      >
        <span className={styles.bestText}>
          <b>{value.toLocaleString("en-US")}</b>
          <span>{unit}</span>
          <strong>{best.name}</strong>
          <span>{best.position}, {best.school}</span>
          <span>#{best.overall_rank} on our board</span>
        </span>
        {photo && !photoFailed && <img src={resizedPhoto(photo, 720, 522)} alt="" className={styles.face} onError={() => setPhotoFailed(true)} />}
      </Link>
      <ol start={2}>
        {others.map(({ prospect: p, value: v }) => (
          <li key={p.id}>
            <PlayerLink prospect={p} detail={`${p.position}, ${p.school}, #${p.overall_rank}`}>
              <span className={styles.value}>{v.toLocaleString("en-US")}</span>
            </PlayerLink>
          </li>
        ))}
      </ol>
      {tied > 0 && (
        <p className={styles.note}>
          {tied} more {tied === 1 ? "player" : "players"} also had {others[others.length - 1].value} {unit}. The higher-ranked ones are shown.
        </p>
      )}
    </div>
  );
}

function RecruitChart({ recruits: { groups, unrated }, top }: { recruits: Recruits; top: number }) {
  const parts = [
    ...groups.map(({ stars, count }) => ({ label: `${stars}-star`, count, color: `color-mix(in srgb, var(--accent) ${[0, 16, 26, 44, 70, 100][stars]}%, var(--bg))` })),
    ...(unrated ? [{ label: "No rating found", count: unrated, color: "var(--track-bg)" }] : []),
  ];
  return (
    <>
      <div className={styles.stack} aria-hidden="true">
        {parts.map((p) => <i key={p.label} style={{ flexGrow: p.count, background: p.color }} title={`${p.label}: ${p.count} of the top ${top}`} />)}
      </div>
      <dl className={styles.parts}>
        {parts.map((p) => (
          <div key={p.label}>
            <dt><i style={{ background: p.color }} aria-hidden="true" />{p.label}</dt>
            <dd>{p.count}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function Combine({ boards }: { boards: DrillBoard[] }) {
  const [chosen, setChosen] = useState(0);
  const { leaders } = boards[chosen];
  return (
    <Question title="Who won the combine?" text={<p>The best results in each drill. Pick one to see its top {leaders.length}.</p>}>
      <Picker label="Drill" options={boards.map((b) => b.label)} chosen={chosen} onChoose={setChosen} />
      <ol className={styles.two}>
        {leaders.map(({ prospect: p, result }) => (
          <li key={p.id}>
            <PlayerLink prospect={p} detail={`${p.position}, ${p.school}, #${p.overall_rank}`}><span className={styles.value}>{result}</span></PlayerLink>
          </li>
        ))}
      </ol>
    </Question>
  );
}

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const inWords = (n: number) => WORDS[n] ?? String(n);

export default function AnalyticsPage({
  top, season, past, undecided, depth, dropOffs, shortages, leaderBoards, schools, recruits, drillBoards, combineNote,
}: Props) {
  const [stat, setStat] = useState(0);

  const deepest = depth[0];
  const thinnest = depth[depth.length - 1];
  const steepest = dropOffs.filter((d) => d.gap).sort((a, b) => spots(b.gap!) - spots(a.gap!))[0];
  const scarcest = shortages[0];
  const [best] = schools;
  const level = schools.filter((s) => s.players.length === best.players.length);
  const overlooked = recruits.groups.filter((g) => g.stars <= 3).reduce((sum, g) => sum + g.count, 0);
  const extreme = (d: Depth) => d.record && ` That is the ${d.record} in any class since ${past.from}.`;

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>{DRAFT_YEAR} Class Analytics</h1>
        <p>Questions fans ask about this class, answered with real numbers.</p>
      </div>

      <Question
        title="Which positions are deepest?"
        answer={deepest.name}
        text={(
          <>
            <p>{deepest.count} of the top {top} players, when a usual class has {Math.round(deepest.usual)}.{extreme(deepest)}</p>
            <p>The thinnest spot is {thinnest.name.toLowerCase()}: {thinnest.count}, when {Math.round(thinnest.usual)} is usual.{extreme(thinnest)}</p>
            {undecided && <p className={styles.note}>Some of these players could still go back to school, so the counts will move until everyone has decided. <Link href="/declarations">See who&apos;s in</Link></p>}
          </>
        )}
      >
        <DepthChart depth={depth} top={top} past={past} />
      </Question>

      {steepest?.gap && (
        <Question
          title="Where does the talent drop off?"
          answer={steepest.name}
          text={(
            <>
              <p>
                After {steepest.gap.after.name} at #{steepest.gap.after.overall_rank}, the next one on our board
                is {steepest.gap.next.name} at #{steepest.gap.next.overall_rank}. That is the longest wait at any position in the top {top}.
              </p>
              <p>Open a position to see its players.</p>
            </>
          )}
        >
          <DropOffChart dropOffs={dropOffs} top={top} first={steepest.position} />
        </Question>
      )}

      <Question
        title="Which need will be hardest to fill?"
        answer={scarcest.name}
        text={(
          <>
            <p>{scarcest.teams.length} teams have them among their four biggest needs. The top {top} has {scarcest.players}.</p>
            <ul className={styles.logos}>
              {scarcest.teams.map((t) => (
                <li key={t.abbr}><Link href={`/teams/${t.slug}`} prefetch={false} aria-label={t.name} title={t.name}><TeamLogo abbr={t.abbr} size={40} /></Link></li>
              ))}
            </ul>
          </>
        )}
      >
        <ShortageChart shortages={shortages} top={top} />
      </Question>

      {leaderBoards.length > 0 && (
        <Question
          title="Who put up the biggest numbers?"
          text={<p>The leaders among players in this class, from the {season} season. Each one shows where they sit on our board, because big numbers and a high rank don&apos;t always go together.</p>}
        >
          <Picker label="Stat" options={leaderBoards.map((b) => b.label)} chosen={stat} onChoose={setStat} />
          <LeaderPanel key={stat} board={leaderBoards[stat]} />
        </Question>
      )}

      {drillBoards.length > 0 && <Combine boards={drillBoards} />}
      {combineNote && (
        <Question title="Who won the combine?" text={<p>{combineNote}</p>} />
      )}

      <Question
        title="Which schools have the most talent?"
        answer={level.length < 3 ? level.map((s) => s.school).join(" and ") : `${inWords(level.length)} schools are tied`}
        text={<p>{best.players.length} players {level.length > 1 ? "each " : ""}in the top {top}. Each photo opens the player&apos;s page.</p>}
      >
        <ul className={styles.schools}>
          {schools.map(({ school, players }) => (
            <li key={school}>
              <CollegeLogo school={school} size={44} />
              <span className={styles.school}>{school}</span>
              <b>{players.length}</b>
              <span className={styles.faces}>
                {players.map((p) => (
                  <Link key={p.id} href={`/players/${p.slug}`} prefetch={false} aria-label={p.name} title={`${p.name}, ${p.position}, #${p.overall_rank}`}>
                    <Headshot prospect={p} size={44} />
                  </Link>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Question>

      <Question
        title="Were they all top recruits?"
        answer={`${overlooked} had three stars or fewer`}
        text={<p>How the top {top} were rated coming out of high school, and the best players the ratings missed.</p>}
      >
        <RecruitChart recruits={recruits} top={top} />
        <ol className={styles.two}>
          {recruits.overlooked.map(({ prospect: p, stars }) => (
            <li key={p.id}><PlayerLink prospect={p} detail={`#${p.overall_rank}, ${p.position}, ${p.school}`}><span className={styles.value}>{stars}-star</span></PlayerLink></li>
          ))}
        </ol>
      </Question>
    </div>
  );
}
