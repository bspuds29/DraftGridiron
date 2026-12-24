"use client";

import Link from "next/link";
import { useState } from "react";
import Headshot from "@/components/ui/Headshot";
import ShareButton from "@/components/ui/ShareButton";
import type { SharedBoard } from "@/lib/shared-board";
import type { SharedPlayer } from "@/lib/shared-draft";
import { DRAFT_YEAR } from "@/lib/site";
import shared from "../../mock/[code]/shared.module.css";
import styles from "./board.module.css";

const SHOWN = 50;

function Name({ player }: { player: SharedPlayer }) {
  // Rank 0 means the player has left our board since, and has no page.
  if (!player.overall_rank) return <>{player.name}</>;
  return <Link href={`/players/${player.slug}`} prefetch={false}>{player.name}</Link>;
}

/** A big board somebody else made. */
export default function SharedBoardView({ board, day }: { board: SharedBoard; day: string }) {
  const { players, bold, total } = board;
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? players : players.slice(0, SHOWN);
  const everyone = showAll || players.length <= SHOWN;

  return (
    <div className={shared.page}>
      <header className={shared.hero}>
        <div>
          <div className={shared.intro}>
            <h1>{DRAFT_YEAR} big board</h1>
            <p>{total} players, shared {day}</p>
            <Link href="/#my-board" className={shared.start}>Make your own board</Link>
          </div>
        </div>
      </header>

      <div className={shared.body}>
        <div className={shared.controls}>
          <ShareButton title={`${DRAFT_YEAR} big board | Draft Gridiron`} className={shared.share} />
        </div>

        <section>
          <h2>Boldest picks</h2>
          {bold.length > 0 ? (
            <>
              <p className={styles.note}>Furthest from our consensus board on the day it was shared.</p>
              <ul className={styles.bold}>
                {bold.map(({ player, place, consensus, gap }) => (
                  <li key={player.id}>
                    <Headshot prospect={player} size={72} />
                    <div>
                      <h3><Name player={player} /></h3>
                      <p className={gap.endsWith("higher") ? styles.higher : styles.lower}>{gap}</p>
                      <p>{player.position}, #{place} here and #{consensus} there</p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className={styles.note}>None yet. This board stays close to our consensus board.</p>}
        </section>

        <section>
          <h2>The board</h2>
          <ol>
            {shown.map((p, i) => (
              <li key={p.id} className={styles.row}>
                <span className={styles.place}>{i + 1}</span>
                <Headshot prospect={p} size={44} />
                <span><b><Name player={p} /></b> <span className={styles.meta}><b>{p.position}</b> {p.school}</span></span>
              </li>
            ))}
          </ol>
          {!everyone && <button type="button" onClick={() => setShowAll(true)} className={styles.more}>Show all {players.length}</button>}
          {everyone && total > players.length && (
            <p className={styles.note}>The other {total - players.length} are in the order of our consensus board.</p>
          )}
        </section>
      </div>
    </div>
  );
}
