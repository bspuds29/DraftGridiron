"use client";

import Link from "next/link";
import { useHour } from "@/hooks/useHour";
import type { SchoolGame } from "@/lib/bowls";
import { gameDay, gameTime, isLeft } from "@/lib/game-time";

/** The next game that is not over yet. Nothing when there is none. */
export default function NextGame({ games, className }: { games: (SchoolGame & { opponentPath: string | null })[]; className: string }) {
  const hour = useHour();
  const game = games.find((g) => isLeft(g, hour));
  if (!game) return null;
  return (
    <section className={className}>
      <h2>Next game</h2>
      <p>
        <b>{gameDay(game.start)}</b> against {game.opponentPath
          ? <Link href={game.opponentPath} prefetch={false}>{game.opponent}</Link>
          : game.opponent}
      </p>
      <p>{[game.name, game.timeUnknown ? "time to be set" : gameTime(game.start), ...game.tv].join(", ")}</p>
    </section>
  );
}
