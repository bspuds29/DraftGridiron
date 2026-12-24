"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import Headshot from "@/components/ui/Headshot";
import { CollegeLogo } from "@/components/ui/Logos";
import type { BowlGame } from "@/lib/bowls";
import { DRAFT_YEAR } from "@/lib/site";
import styles from "./watch.module.css";

const HOUR_MS = 3_600_000;
/** A game is dropped from the list once it is surely over. */
const GAME_HOURS = 4;
const SHOWN = 4;
const ZONE = "America/New_York";

const dayOf = (start: string) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date(start));
const dayName = (start: string) => new Intl.DateTimeFormat("en-US", { timeZone: ZONE, weekday: "long", month: "long", day: "numeric" }).format(new Date(start));
const time = (start: string) => `${new Intl.DateTimeFormat("en-US", { timeZone: ZONE, hour: "numeric", minute: "2-digit" }).format(new Date(start)).replace(":00", "")} ET`;

function onReturn(update: () => void) {
  document.addEventListener("visibilitychange", update);
  return () => document.removeEventListener("visibilitychange", update);
}
/** The hour it is now, or 0 while the page is made on the server, which cannot know when it will be read. */
const useHour = () => useSyncExternalStore(onReturn, () => Math.floor(Date.now() / HOUR_MS), () => 0);

const early = (game: BowlGame, top: number) => game.teams.flatMap((t) => t.players).filter((p) => p.overall_rank <= top).length;

function Side({ team }: { team: BowlGame["teams"][number] }) {
  const [all, setAll] = useState(false);
  const { school, players } = team;
  return (
    <div>
      <h4><CollegeLogo school={school} size={40} /> {school}</h4>
      {players.length === 0 && <p className={styles.none}>Nobody on our board</p>}
      <ul>
        {(all ? players : players.slice(0, SHOWN)).map((p) => (
          <li key={p.id}>
            <Link href={`/players/${p.slug}`} prefetch={false} className={styles.player}>
              <Headshot prospect={p} size={44} />
              <span><b>{p.name}</b><span>{p.position}, #{p.overall_rank}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {!all && players.length > SHOWN && (
        <button type="button" onClick={() => setAll(true)} className={styles.more}>
          Show {players.length - SHOWN} more<span className="sr-only"> from {school}</span>
        </button>
      )}
    </div>
  );
}

function Game({ game, top, withDay }: { game: BowlGame; top: number; withDay: boolean }) {
  const count = early(game, top);
  return (
    <article className={styles.game}>
      <div className={styles.when}>
        {withDay && <p>{dayName(game.start)}</p>}
        <p><b>{game.timeUnknown ? "Time to be set" : time(game.start)}</b></p>
        {game.tv.length > 0 && <p>{game.tv.join(", ")}</p>}
        <h3>{game.name}</h3>
        {count > 0 && <p className={styles.count}>{count} of our top {top}</p>}
      </div>
      {game.teams.map((team) => <Side key={team.school} team={team} />)}
    </article>
  );
}

export default function WatchClient({ games, over, top }: { games: BowlGame[]; over: boolean; top: number }) {
  const [byPlayers, setByPlayers] = useState(false);
  const hour = useHour();
  const left = games.filter((g) => Date.parse(g.start) / HOUR_MS + GAME_HOURS > hour);
  const days = [...Map.groupBy(left, (g) => dayOf(g.start)).values()];
  const ranked = [...left].sort((a, b) => early(b, top) - early(a, top) || a.start.localeCompare(b.start));
  const best = ranked[0];

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <h1>Who to watch</h1>
          {left.length > 0 ? (
            <p>
              The {left.length === 1 ? "last game" : `${left.length} bowl and playoff games left`}, with the {DRAFT_YEAR} prospects on both teams.
              {left.length > 1 && early(best, top) > 0 && ` ${best.teams[0].school} against ${best.teams[1].school} has the most of our top ${top}, with ${early(best, top)}.`}
            </p>
          ) : (
            <p>{over ? "The college season is over. The combine is next." : "The next games go up on Tuesday, once the teams are known."}</p>
          )}
        </div>
        {left.length > 1 && (
          <div className="segmented" role="group" aria-label="Order of the games">
            <button type="button" aria-pressed={!byPlayers} onClick={() => setByPlayers(false)}>By day</button>
            <button type="button" aria-pressed={byPlayers} onClick={() => setByPlayers(true)}>Most prospects</button>
          </div>
        )}
      </div>
      {left.length > 0 && (
        <p className={styles.note}>Some players skip their bowl to get ready for the draft, and others are hurt. We don&apos;t track that, so check before kickoff.</p>
      )}
      {byPlayers
        ? <section>{ranked.map((g) => <Game key={g.id} game={g} top={top} withDay />)}</section>
        : days.map((list) => (
          <section key={list[0].id}>
            <h2>{dayName(list[0].start)}</h2>
            {list.map((g) => <Game key={g.id} game={g} top={top} withDay={false} />)}
          </section>
        ))}
    </div>
  );
}
