"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import PlayerSearch from "@/components/prospect/PlayerSearch";
import ShareButton from "@/components/ui/ShareButton";
import { useCollegeData } from "@/hooks/useCollegeData";
import { getLogoMark } from "@/lib/college-logos";
import {
  boardRows, combineRows, compareUrl, MATCHUPS, MAX_PLAYERS, profileRows, rivalsOf, statRows, type Range, type Row,
} from "@/lib/compare";
import { getPlayerPercentiles, GROUP_NAMES } from "@/lib/percentiles";
import type { SchoolColor } from "@/lib/prospect-cards";
import { COMBINE_NOTE, SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import type { Prospect } from "@/types";
import PlayerPhoto from "./PlayerPhoto";
import styles from "./compare.module.css";

interface Props {
  schools: Record<string, SchoolColor>;
  /** Highest and lowest rank on the boards, by player id. */
  ranges: Record<string, Range>;
}

/** The address holds the players, so a comparison can be shared and Back works. */
const show = (players: Prospect[]) => window.history.pushState(null, "", compareUrl(players));

function Matchup({ pair, schools }: { pair: [Prospect, Prospect]; schools: Props["schools"] }) {
  return (
    <Link href={compareUrl(pair)} prefetch={false} className={styles.matchup}>
      {pair.map((p) => (
        <span key={p.id} className={styles.half}>
          <span className={`${styles.stage} ${schools[p.school]?.light ? styles.light : ""}`} style={{ background: schools[p.school]?.color }}>
            <PlayerPhoto player={p} width={420} lazy />
          </span>
          <span className={styles.plate}><b>{p.name}</b> <span>{p.position}, {p.school}</span></span>
        </span>
      ))}
    </Link>
  );
}

function Rows({ title, note, rows, players }: { title: string; note?: string; rows: Row[]; players: Prospect[] }) {
  if (!rows.length && !note) return null;
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {note && <p className={styles.note}>{note}</p>}
      {rows.length > 0 && (
        <div role="table" aria-label={title}>
          <div role="row" className="sr-only">
            <span role="columnheader">Number</span>
            {players.map((p) => <span key={p.id} role="columnheader">{p.name}</span>)}
          </div>
          {rows.map(({ label, values, best, bars }) => (
            <div key={label} role="row" className={styles.row}>
              <span role="rowheader" className={styles.label}><span>{label}</span></span>
              {values.map((value, i) => (
                <span key={players[i].id} role="cell" className={`${styles.value} ${best.includes(i) ? styles.best : ""}`}>
                  {value ?? <span className={styles.missing}>No data</span>}
                  {bars && value !== null && <span className={styles.bar} aria-hidden="true"><i style={{ width: `${bars[i]}%` }} /></span>}
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Numbers({ players, ranges }: { players: Prospect[]; ranges: Props["ranges"] }) {
  const data = useCollegeData(true);
  const profiles = useMemo(
    () => (data && data !== "failed" ? players.map((p) => getPlayerPercentiles(p, SEED_PROSPECTS, data.stats, data.profiles).profile) : null),
    [data, players],
  );
  const position = players.every((p) => p.position === players[0].position) ? `the other ${GROUP_NAMES[players[0].position]}` : "their position";

  return (
    <>
      <Rows title="On the board" note="The better number is in bold." rows={boardRows(players, ranges)} players={players} />
      {data === "failed" ? (
        <p className={styles.note}>Stats could not be loaded. Refresh the page to try again.</p>
      ) : data && profiles ? (
        <>
          <Rows title={`${DRAFT_YEAR - 1} season`} {...statRows(players, data.stats)} players={players} />
          <Rows
            title={`Against ${position}`}
            note={`80 means better than 80% of the others at the position in the ${DRAFT_YEAR} class.`}
            rows={profileRows(profiles)}
            players={players}
          />
        </>
      ) : <p className={styles.note} role="status">Loading stats…</p>}
      <Rows title="Combine results" note={COMBINE_NOTE ?? undefined} rows={combineRows(players)} players={players} />
    </>
  );
}

function Comparison({ schools, ranges }: Props) {
  const ids = useSearchParams().get("ids") ?? "";
  const players = useMemo(() => {
    const found = [...new Set(ids.split(","))].flatMap((id) => SEED_PROSPECTS.find((p) => p.id === id.trim()) ?? []);
    return found.slice(0, MAX_PLAYERS);
  }, [ids]);
  /** The place whose player is being swapped. One past the last means adding a player. */
  const [searching, setSearching] = useState<{ ids: string; slot: number } | null>(null);
  const slot = searching?.ids === ids ? searching.slot : null;
  const search = (place: number | null) => setSearching(place === null ? null : { ids, slot: place });

  const ready = players.length >= 2;
  const empty = ready ? (slot === players.length ? 1 : 0) : 2 - players.length;
  const columns = players.length + empty;
  const put = (player: Prospect, place: number) => show(players.toSpliced(place, 1, player));

  return (
    <>
      <div className={columns > 2 ? styles.wide : undefined}>
        <div className={`${styles.columns} ${columns === 2 ? styles.pair : ""}`} style={{ "--players": columns } as React.CSSProperties}>
          <div className={styles.band}>
            {players.map((p) => {
              const school = schools[p.school];
              const logo = getLogoMark(p.school, 240);
              return (
                <div key={p.id} className={`${styles.side} ${school?.light ? styles.light : ""}`} style={{ background: school?.color }}>
                  <div className={styles.who}>
                    <h2><Link href={`/players/${p.slug}`} prefetch={false}>{p.name}</Link></h2>
                    <p>{p.position}, {p.school}</p>
                    {logo && <img src={logo} alt="" className={styles.mark} onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />}
                  </div>
                  <PlayerPhoto player={p} width={880} />
                </div>
              );
            })}
            {Array.from({ length: empty }, (_, i) => (
              <div key={i} className={styles.empty}>
                <PlayerSearch
                  label={["First player", "Second player"][players.length + i] ?? "Add a player"}
                  taken={players}
                  onPick={(p) => put(p, players.length)}
                  onCancel={ready ? () => search(null) : undefined}
                />
              </div>
            ))}
          </div>
          {players.length > 0 && (
            <div className={styles.controls}>
              {players.map((p, i) => (
                <div key={p.id}>
                  {slot === i ? (
                    <PlayerSearch label={`Swap ${p.name} for`} taken={players} onPick={(next) => put(next, i)} onCancel={() => search(null)} className={styles.search} />
                  ) : (
                    <>
                      <button type="button" aria-label={`Change ${p.name}`} onClick={() => search(i)}>Change</button>
                      <button type="button" aria-label={`Remove ${p.name}`} onClick={() => show(players.filter((other) => other !== p))}>Remove</button>
                    </>
                  )}
                </div>
              ))}
              {empty > 0 && <div>{ready && <button type="button" onClick={() => search(null)}>Cancel</button>}</div>}
            </div>
          )}
          {ready && (
            <div className={styles.numbers}>
              <Numbers players={players} ranges={ranges} />
            </div>
          )}
        </div>
      </div>

      <div className={styles.inner}>
        {ready && players.length < MAX_PLAYERS && slot !== players.length && (
          <div className={styles.after}>
            <button type="button" onClick={() => { search(players.length); window.scrollTo({ top: 0 }); }}>Add another player</button>
          </div>
        )}
        <section className={styles.matchups}>
          <h2>{players.length === 1 ? `Closest to ${players[0].name}` : ready ? "More matchups" : "Tap a matchup"}</h2>
          <div className={styles.grid}>
            {(players.length === 1 ? rivalsOf(players[0], 6).map((p): [Prospect, Prospect] => [players[0], p]) : MATCHUPS)
              .filter((pair) => !ready || !pair.every((p) => players.includes(p)))
              .map((pair) => <Matchup key={pair[1].id} pair={pair} schools={schools} />)}
          </div>
        </section>
      </div>
    </>
  );
}

export default function ComparePage(props: Props) {
  return (
    <div className={styles.page}>
      <div className={`${styles.inner} ${styles.top}`}>
        <h1>Compare</h1>
        <ShareButton title="Compare prospects | Draft Gridiron" />
      </div>
      <Suspense fallback={<div className={styles.loading} />}>
        <Comparison {...props} />
      </Suspense>
    </div>
  );
}
