"use client";

import Link from "next/link";
import { useState } from "react";
import ProspectCard from "@/components/prospect/ProspectCard";
import Headshot from "@/components/ui/Headshot";
import { CollegeLogo } from "@/components/ui/Logos";
import type { Returning } from "@/lib/declarations";
import { formatMonthDay, STATUS_LABELS } from "@/lib/draft-status";
import { HEADSHOTS } from "@/lib/headshots";
import type { SchoolColor } from "@/lib/prospect-cards";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import { formatDay } from "@/lib/utils";
import type { EntryStatus, Position } from "@/types";
import styles from "./declarations.module.css";

const TOP = 100;
const LATEST_SHOWN = 6;
const ROWS_SHOWN = 24;
const STATUSES: EntryStatus[] = ["open", "declared", "senior"];
const NO_INFO = { figures: [], sizeOnly: true };

const LATEST = SEED_PROSPECTS
  .filter((p) => p.entry?.date && p.overall_rank <= TOP)
  .sort((a, b) => b.entry!.date!.localeCompare(a.entry!.date!) || a.overall_rank - b.overall_rank)
  .slice(0, LATEST_SHOWN);
const POSITIONS = [...new Set(SEED_PROSPECTS.map((p) => p.position))];

export default function DeclarationsClient({ schools, returning, updated, deadline }: {
  schools: Record<string, SchoolColor>; returning: Returning[]; updated: string; deadline: string;
}) {
  const [everyone, setEveryone] = useState(false);
  const [status, setStatus] = useState<EntryStatus>("open");
  const [position, setPosition] = useState<Position | "">("");
  const [all, setAll] = useState(false);

  const inTop = SEED_PROSPECTS.filter((p) => p.overall_rank <= TOP);
  const topCount = (s: EntryStatus) => inTop.filter((p) => p.entry?.status === s).length;
  const pool = (everyone ? SEED_PROSPECTS : inTop).filter((p) => !position || p.position === position);
  const rows = pool.filter((p) => p.entry?.status === status);
  const shown = all ? rows : rows.slice(0, ROWS_SHOWN);

  return (
    <>
      <div className={styles.top}>
        <h1>Who&apos;s in the {DRAFT_YEAR} draft</h1>
        <p>
          {topCount("declared")} of the top {TOP} have declared, and {topCount("open")} haven&apos;t announced a decision.
          The NFL&apos;s deadline is {formatMonthDay(deadline)}. Updated {formatDay(updated)}.
        </p>
      </div>

      {LATEST.length > 0 && (
        <section>
          <h2>Latest to declare</h2>
          <p className={styles.note}>The newest announcements from the top {TOP}.</p>
          <div className={styles.cards}>
            {LATEST.map((p) => (
              <ProspectCard
                key={p.id}
                prospect={p}
                photo={HEADSHOTS[p.id]}
                info={NO_INFO}
                school={schools[p.school]}
                rank={p.overall_rank}
                showPosition
                note={formatMonthDay(p.entry!.date!)}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className={styles.heading}>
          <h2>Player by player</h2>
          <div className={styles.filters}>
            <select
              aria-label="Position"
              value={position}
              onChange={(e) => setPosition(e.target.value as Position | "")}
              className={styles.select}
            >
              <option value="">All positions</option>
              {POSITIONS.map((p) => <option key={p}>{p}</option>)}
            </select>
            <div className="segmented" role="group" aria-label="Which players to show">
              <button type="button" aria-pressed={!everyone} onClick={() => setEveryone(false)}>Top {TOP}</button>
              <button type="button" aria-pressed={everyone} onClick={() => setEveryone(true)}>Everyone</button>
            </div>
          </div>
        </div>
        <div className={styles.statuses} role="group" aria-label="Decision">
          {STATUSES.map((s) => {
            const count = pool.filter((p) => p.entry?.status === s).length;
            return (
              <button key={s} type="button" aria-pressed={status === s} data-status={s} onClick={() => { setStatus(s); setAll(false); }} style={{ flexGrow: count }}>
                <b>{count}</b> <span>{STATUS_LABELS[s]}</span>
              </button>
            );
          })}
        </div>
        {rows.length === 0 && <p className={styles.note}>No players here.</p>}
        <ol className={styles.list}>
          {shown.map((p) => (
            <li key={p.id}>
              <Link href={`/players/${p.slug}`} prefetch={false} className={styles.row}>
                <span className={styles.rank}>{p.overall_rank}</span>
                <Headshot prospect={p} size={48} />
                <span className={styles.who}>
                  <span className={styles.name}>{p.name}</span>
                  <span className={styles.meta}>{p.position}, {p.school}</span>
                </span>
                {p.entry?.date && <span className={styles.date}>{formatMonthDay(p.entry.date)}</span>}
              </Link>
            </li>
          ))}
        </ol>
        {rows.length > ROWS_SHOWN && (
          <button type="button" className={styles.more} aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? "Show fewer" : `See all ${rows.length}`}
          </button>
        )}
      </section>

      {returning.length > 0 && (
        <section>
          <h2>Going back to school</h2>
          <p className={styles.note}>Players from our board who will play another college season instead.</p>
          <ul className={styles.list}>
            {returning.map((p) => (
              <li key={`${p.name}${p.school}`} className={styles.back}>
                <CollegeLogo school={p.school} size={40} />
                <span className={styles.who}>
                  <span className={styles.name}>{p.name}</span>
                  <span className={styles.meta}>{p.position}, {p.school}</span>
                </span>
                <span className={styles.date}>{formatMonthDay(p.date)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
