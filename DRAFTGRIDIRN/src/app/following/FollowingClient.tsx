"use client";

import Link from "next/link";
import { useState } from "react";
import FollowStar from "@/components/prospect/FollowStar";
import PlayerSearch from "@/components/prospect/PlayerSearch";
import Headshot from "@/components/ui/Headshot";
import { CollegeLogo } from "@/components/ui/Logos";
import { toggleFollow, useFollowed, type Followed } from "@/hooks/useFollowed";
import { useHour } from "@/hooks/useHour";
import type { Movement } from "@/lib/board-trends";
import type { SchoolGame } from "@/lib/bowls";
import type { Returning } from "@/lib/declarations";
import { entryLine, formatMonthDay } from "@/lib/draft-status";
import { gameDay, gameTime, isLeft } from "@/lib/game-time";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import type { Prospect } from "@/types";
import styles from "./following.module.css";

const SUGGESTED = 8;
const BY_ID = new Map(SEED_PROSPECTS.map((p) => [p.id, p]));

interface Props {
  games: Record<string, SchoolGame[]>;
  seasonOver: boolean;
  movement: Movement | null;
  returning: Returning[];
}

interface Row { prospect: Prospect; game?: SchoolGame }

const list = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);
const players = (count: number) => `${count} ${count === 1 ? "player" : "players"}`;

function Who({ prospect: p, size }: { prospect: Prospect; size: number }) {
  return (
    <Link href={`/players/${p.slug}`} prefetch={false} className={styles.who}>
      <Headshot prospect={p} size={size} />
      <span>
        <b>{p.name}</b>
        <span>{p.position}, {p.school}</span>
        <span>#{p.overall_rank} on our board</span>
      </span>
    </Link>
  );
}

function Moved({ prospect: p, movement }: { prospect: Prospect; movement: Movement }) {
  const before = movement.before[p.id];
  const spots = before - p.overall_rank;
  if (!before) return <p className={styles.up}>New to the board</p>;
  if (!spots) return <p>Same spot as {formatMonthDay(movement.from)}</p>;
  return <p className={spots > 0 ? styles.up : styles.down}>{spots > 0 ? "Up" : "Down"} {Math.abs(spots)} since {formatMonthDay(movement.from)}</p>;
}

/** Someone who has come off our board, usually because they are going back to school. */
function Gone({ player, returning, onToggle }: { player: Followed; returning?: Returning; onToggle: () => void }) {
  return (
    <li className={styles.row}>
      <FollowStar player={player} onToggle={onToggle} />
      <div className={styles.who}>
        {returning && <CollegeLogo school={returning.school} size={56} />}
        <span>
          <b>{player.name}</b>
          {returning && <span>{returning.position}, {returning.school}</span>}
        </span>
      </div>
      <div className={styles.fact}>
        <h3>{returning ? "Going back to school" : "No longer on our board"}</h3>
        {returning && <p>Announced {formatMonthDay(returning.date)}</p>}
      </div>
    </li>
  );
}

export default function FollowingClient({ games, seasonOver, movement, returning }: Props) {
  const followed = useFollowed();
  const hour = useHour();
  const [byGame, setByGame] = useState(false);
  /** Unstarred on this visit. They stay on the page, so a slip is easy to take back. */
  const [dropped, setDropped] = useState<Followed[]>([]);

  const isOn = (id: string) => !!followed?.some((p) => p.id === id);
  const everyone = [...(followed ?? []), ...dropped.filter((p) => !isOn(p.id))];
  const rows = everyone.flatMap(({ id }): Row[] => {
    const prospect = BY_ID.get(id);
    // Someone who sat out the season has no next game, whatever their school plays.
    return prospect ? [{ prospect, game: prospect.absence ? undefined : games[prospect.school]?.find((g) => isLeft(g, hour)) }] : [];
  }).sort((a, b) => a.prospect.overall_rank - b.prospect.overall_rank);
  const gone = everyone.filter((p) => !BY_ID.has(p.id));
  const shown = byGame
    ? [...rows].sort((a, b) => (a.game?.start ?? "9").localeCompare(b.game?.start ?? "9"))
    : rows;

  const current = rows.filter((r) => isOn(r.prospect.id));
  const playing = current.filter((r) => r.game).length;
  const declared = current.filter((r) => r.prospect.entry?.status === "declared").length;
  const summary = list([
    ...(playing ? [`${playing} ${playing === 1 ? "has" : "have"} a game left`] : []),
    ...(declared ? [`${declared} ${declared === 1 ? "has" : "have"} declared`] : []),
  ]);
  const anyGame = rows.some((r) => r.game);

  const drop = (player: Followed) => () => setDropped([...dropped.filter((p) => p.id !== player.id), { id: player.id, name: player.name }]);

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>Players you follow</h1>
        {everyone.length > 0
          ? <p>You follow {players(followed?.length ?? 0)}.{summary && ` ${summary[0].toUpperCase()}${summary.slice(1)}.`}</p>
          : <p>Star a player to see their next game, whether they&apos;ve declared, and their moves on our board. Your list is saved in this browser.</p>}
      </div>

      {followed && (
        <div className={styles.tools}>
          <PlayerSearch
            label="Add a player"
            taken={SEED_PROSPECTS.filter((p) => isOn(p.id))}
            onPick={toggleFollow}
            className={styles.search}
          />
          {anyGame && rows.length > 1 && (
            <div className="segmented" role="group" aria-label="Order of the players">
              <button type="button" aria-pressed={!byGame} onClick={() => setByGame(false)}>By rank</button>
              <button type="button" aria-pressed={byGame} onClick={() => setByGame(true)}>Next game</button>
            </div>
          )}
        </div>
      )}

      {everyone.length > 0 && (
        <>
          <ul className={styles.list}>
            {gone.map((player) => (
              <Gone key={player.id} player={player} returning={returning.find((r) => r.name === player.name)} onToggle={drop(player)} />
            ))}
            {shown.map(({ prospect: p, game }) => (
              <li key={p.id} className={styles.row}>
                <FollowStar player={p} onToggle={isOn(p.id) ? drop(p) : undefined} />
                <Who prospect={p} size={72} />
                <div className={styles.fact}>
                  {game ? (
                    <>
                      <h3>{gameDay(game.start)}</h3>
                      <p>{p.school} against {game.opponent}</p>
                      <p>{[game.timeUnknown ? "Time to be set" : gameTime(game.start), ...game.tv].join(", ")}</p>
                    </>
                  ) : !seasonOver && <p>No game on the schedule</p>}
                </div>
                <div className={styles.fact}>
                  <h3 data-status={p.entry?.status}>{entryLine(p)}</h3>
                  {movement && <Moved prospect={p} movement={movement} />}
                </div>
              </li>
            ))}
          </ul>
          <div className={styles.notes}>
            {anyGame && <p>Some players skip their bowl to get ready for the draft, and others are hurt. We don&apos;t track that, so check before kickoff.</p>}
            {!movement && <p>Moves up and down our board show here after the next board update.</p>}
            <p>Your list is saved in this browser.</p>
          </div>
        </>
      )}

      {followed && everyone.length === 0 && (
        <section>
          <h2>The top of our board</h2>
          <ul className={styles.suggested}>
            {SEED_PROSPECTS.slice(0, SUGGESTED).map((p) => (
              <li key={p.id}><FollowStar player={p} /><Who prospect={p} size={56} /></li>
            ))}
          </ul>
          <p className={styles.more}>You&apos;ll also find stars on the <Link href="/players">Prospects page</Link> and on every player&apos;s page.</p>
        </section>
      )}
    </div>
  );
}
