"use client";

import Link from "next/link";
import PlayerSearch from "@/components/prospect/PlayerSearch";
import Facts from "@/components/ui/Facts";
import Headshot from "@/components/ui/Headshot";
import ShareButton from "@/components/ui/ShareButton";
import { isOver, isSolved, MAX_GUESSES, useGuessGame, type Round } from "@/hooks/useGuessGame";
import { getLogoMark } from "@/lib/college-logos";
import type { GamePlayer } from "@/lib/daily-game";
import { formatMonthDay } from "@/lib/draft-status";
import { HEADSHOTS, resizedPhoto } from "@/lib/headshots";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import { formatHeight } from "@/lib/utils";
import type { Position, Prospect } from "@/types";
import styles from "./guess.module.css";

const PLAYERS = new Map(SEED_PROSPECTS.map((p) => [p.id, p]));

const POSITION_NAMES: Record<Position, string> = {
  QB: "Quarterback", RB: "Running back", WR: "Receiver", TE: "Tight end", OT: "Offensive tackle", IOL: "Guard or center",
  EDGE: "Edge rusher", DL: "Defensive lineman", LB: "Linebacker", CB: "Cornerback", S: "Safety", K: "Kicker", P: "Punter", LS: "Long snapper",
};

const RANKS = [10, 25, 50, 100, 150, 200];
function rankRange(rank: number) {
  const i = RANKS.findIndex((end) => rank <= end);
  return i < 0 ? `Below #${RANKS.at(-1)}` : `Between #${i ? RANKS[i - 1] + 1 : 1} and #${RANKS[i]}`;
}

interface Clue { label: string; value: string; /** For the skip button: "Skip and see …". */ next: string }

/** One clue to start with and one more after every miss. The fifth also turns the silhouette into a blurred photo. */
const PHOTO_CLUE = 5;
function cluesFor(p: Prospect, season: string): Clue[] {
  const size = [p.height_in && formatHeight(p.height_in), p.weight_lbs && `${p.weight_lbs} lbs`].filter(Boolean);
  return [
    { label: "Position", value: [POSITION_NAMES[p.position], ...size].join(", "), next: "" },
    { label: "Conference", value: p.conference === "Ind." ? "Independent" : p.conference ?? "Not in a major conference", next: "the conference" },
    { label: `${DRAFT_YEAR - 1} season`, value: season, next: "the stats" },
    { label: "Our board", value: rankRange(p.overall_rank), next: "the rank" },
    { label: "Photo", value: "Now in color, but blurry", next: "a blurry photo" },
    { label: "School", value: p.school, next: "the school" },
  ];
}

const SQUARES = { hit: "🟩", miss: "⬛", unused: "⬜" };
function shareText(round: Round, day: string) {
  const marks = Array.from({ length: MAX_GUESSES }, (_, i) =>
    i >= round.guesses.length ? SQUARES.unused : round.guesses[i] === round.answer ? SQUARES.hit : SQUARES.miss);
  const score = isSolved(round) ? `${round.guesses.length} of ${MAX_GUESSES}` : `Missed, 0 of ${MAX_GUESSES}`;
  return `Who's that Prospect? ${formatMonthDay(day)}: ${score}\n${marks.join("")}\n${window.location.origin}/guess`;
}

function scoreLine(round: Round) {
  if (!isSolved(round)) return "Out of guesses";
  return round.guesses.length === 1 ? "Got it on the first guess!" : `Got it in ${round.guesses.length}`;
}

export default function GuessClient({ start, days, players }: { start: string; days: string[]; players: Record<string, GamePlayer> }) {
  const game = useGuessGame(start, days);
  const answer = game && PLAYERS.get(game.round.answer);
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>Who&apos;s that Prospect?</h1>
        <p>A new player every day. You get {MAX_GUESSES} guesses, and every miss gives you another clue.</p>
      </div>
      {answer && <Game game={game} answer={answer} info={players[answer.id]} />}
    </div>
  );
}

function Game({ game, answer, info }: { game: NonNullable<ReturnType<typeof useGuessGame>>; answer: Prospect; info?: GamePlayer }) {
  const { round, day } = game;
  const over = isOver(round);
  const clues = cluesFor(answer, info?.season ?? "");
  const shown = clues.slice(0, over ? undefined : round.guesses.length + 1);
  const upcoming = clues[shown.length];
  const guessed = round.guesses.flatMap((id) => PLAYERS.get(id ?? "") ?? []);
  const misses = guessed.filter((p) => p !== answer);
  const photo = HEADSHOTS[answer.id];
  const logo = over && getLogoMark(answer.school, 500);
  const look = over ? "" : shown.length >= PHOTO_CLUE ? styles.blurred : styles.hidden;

  function pick(player: Prospect) {
    game.guess(player.id);
    // Puts a phone's keyboard away, so the new clue can be seen.
    if (window.matchMedia("(pointer: coarse)").matches) (document.activeElement as HTMLElement | null)?.blur();
  }

  return (
    <div className={styles.game}>
      <div
        className={`${styles.stage} ${over && info?.color?.light ? styles.light : ""}`}
        style={over && info?.color ? { background: info.color.color } : undefined}
      >
        {logo && <img src={logo} alt="" className={styles.mark} />}
        <img src={resizedPhoto(photo, 880, 638)} alt={over ? answer.name : "The player to guess"} width={440} height={319} className={`${styles.face} ${look}`} draggable={false} />
      </div>

      <div className={styles.side}>
        <ol className={styles.tries} aria-label={`${round.guesses.length} of ${MAX_GUESSES} guesses used`}>
          {Array.from({ length: MAX_GUESSES }, (_, i) => (
            <li key={i} data-used={i < round.guesses.length} data-hit={round.guesses[i] === round.answer} />
          ))}
        </ol>

        {over ? (
          <div role="status">
            <p className={styles.score}>{scoreLine(round)}</p>
            <h2>{answer.name}</h2>
            <p className={styles.meta}>{answer.position}, {answer.school}, #{answer.overall_rank} on our board</p>
            <div className={styles.actions}>
              <ShareButton title="Who's that Prospect?" text={shareText(round, day)} className={styles.primary} />
              <Link href={`/players/${answer.slug}`} className={styles.secondary}>See the player page</Link>
            </div>
            <Facts
              items={[[String(game.played), "played"], [String(game.solved), "solved"], [String(game.streak), game.streak === 1 ? "day streak" : "days in a row"]]}
              className={styles.record}
            />
            <p className={styles.note}>The next player is up tomorrow.</p>
          </div>
        ) : (
          <>
            <div className={styles.answer}>
              <PlayerSearch label={`Guess ${round.guesses.length + 1} of ${MAX_GUESSES}`} taken={guessed} onPick={pick} className={styles.search} />
              <button type="button" className={styles.skip} onClick={() => game.guess(null)}>
                {upcoming ? `Skip and see ${upcoming.next}` : "Give up"}
              </button>
            </div>
            <p className="sr-only" role="status">
              {round.guesses.length > 0 && `Not right. New clue: ${shown.at(-1)!.label}, ${shown.at(-1)!.value}.`}
            </p>
          </>
        )}

        <dl className={styles.clues}>
          {shown.filter((c) => !over || c.label !== "Photo").map(({ label, value }) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>

        {misses.length > 0 && (
          <div className={styles.misses}>
            <h3>Not {misses.length === 1 ? "this player" : "these players"}</h3>
            <ul>
              {misses.map((p) => (
                <li key={p.id}>
                  <Headshot prospect={p} size={40} />
                  <span><b>{p.name}</b> {p.position}, {p.school}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
