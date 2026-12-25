"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Headshot from "@/components/ui/Headshot";
import SharePicture from "@/components/ui/SharePicture";
import { boldest } from "@/lib/board-link";
import { getLogoMark } from "@/lib/college-logos";
import { resizedPhoto } from "@/lib/headshots";
import { BOARD_MESSAGE, boardLink, boardPictures, hasMyBoard, saveMyBoard } from "@/lib/my-board";
import type { CardInfo, SchoolColor } from "@/lib/prospect-cards";
import { DRAFT_YEAR } from "@/lib/site";
import { nextPair, rankPlayers, type Answer } from "@/lib/this-or-that";
import { formatHeight } from "@/lib/utils";
import type { Prospect } from "@/types";
import styles from "./this-or-that.module.css";

export interface GamePlayer {
  prospect: Prospect;
  photo?: string;
  info: CardInfo;
  school: SchoolColor | null;
}

interface Game {
  answers: Answer[];
  /** The pair behind each answer, left side first, so undo puts it back as it was. */
  shown: [number, number][];
  skipped: [number, number][];
  /** Null before the first pair, and once nothing is left to ask. */
  pair: [number, number] | null;
  /** The number of picks after which the board is shown. */
  goal: number;
}

const PICKS = 30;
const MORE = 10;
const BOLD_SHOWN = 4;
const KEY = `dg_this_or_that_${DRAFT_YEAR}`;
/** Coming back later than this starts a new game, like a mock draft. */
const KEEP_MS = 15 * 60 * 1000;
/** Long enough to see which card was tapped. */
const PAUSE_MS = 260;

const newGame = (count: number): Game => ({ answers: [], shown: [], skipped: [], pair: nextPair(count, []), goal: PICKS });

function readGame(ids: string): Game | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    // The board may have been updated since, and the numbers in a game follow its order.
    return saved && saved.ids === ids && Date.now() - saved.at < KEEP_MS ? saved.game : null;
  } catch {
    return null;
  }
}

function Card({ player, state, onPick }: { player: GamePlayer; state?: "picked" | "passed"; onPick: () => void }) {
  const { prospect: p, photo, info, school } = player;
  const [failed, setFailed] = useState(false);
  const logo = getLogoMark(p.school, 300);
  const size = [p.height_in && formatHeight(p.height_in), p.weight_lbs && `${p.weight_lbs} lbs`].filter(Boolean).join(", ");
  return (
    <button
      type="button"
      onClick={onPick}
      data-state={state}
      className={`${styles.card} ${school?.light ? styles.light : ""}`}
      style={school ? { background: school.color } : undefined}
    >
      <span className={styles.stage}>
        {logo && <img src={logo} alt="" className={styles.mark} onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />}
        {photo && !failed
          ? <img src={resizedPhoto(photo, 880, 638)} alt="" className={styles.face} onError={() => setFailed(true)} />
          : <span className={styles.initials} aria-hidden="true">{p.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}</span>}
      </span>
      <span className={styles.plate}>
        <span className={styles.name}>{p.name}</span>
        <span className={styles.meta}><b>{p.position}</b> {p.school}</span>
        {!info.sizeOnly && info.figures.map(([value, label]) => <span key={label} className={styles.figure}><b>{value}</b> {label}</span>)}
        {size && <span className={styles.figure}>{size}</span>}
      </span>
    </button>
  );
}

function Results({ players, rest, game, onMore, onRestart }: {
  players: GamePlayer[];
  rest: Pick<Prospect, "id" | "overall_rank">[];
  game: Game;
  onMore: () => void;
  onRestart: () => void;
}) {
  const router = useRouter();
  const [replaces] = useState(hasMyBoard);
  const [failed, setFailed] = useState(false);
  const mine = rankPlayers(players.length, game.answers).map((i) => players[i].prospect);
  const board = [...mine, ...rest];
  const bold = boldest(mine).slice(0, BOLD_SHOWN);

  function save() {
    if (saveMyBoard("TOP100", board.map((p) => p.id))) router.push("/#my-board");
    else setFailed(true);
  }

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>Your top {mine.length}</h1>
        <p>Made from your {game.answers.length} picks. It agrees with every one of them.</p>
      </div>
      <div className={styles.actions}>
        <button type="button" onClick={save} className={styles.primary}>{replaces ? "Replace My Board with this" : "Save as My Board"}</button>
        <SharePicture choices={boardPictures(mine)} message={BOARD_MESSAGE} link={() => boardLink(board)} whole="board" className={styles.secondary} />
        {game.pair && <button type="button" onClick={onMore} className={styles.secondary}>{MORE} more picks</button>}
        <button type="button" onClick={onRestart} className={styles.secondary}>Start over</button>
      </div>
      <p className={styles.note}>
        {failed
          ? "This browser doesn't let the site save your board. You can still share it."
          : `On My Board you can move anyone by hand. Players ${mine.length + 1} to ${board.length} follow in our order.${replaces ? " This replaces the board you have saved." : ""}`}
      </p>

      {bold.length > 0 && (
        <section>
          <h2>Your boldest picks</h2>
          <ul className={styles.bold}>
            {bold.map(({ place, consensus }) => {
              const player = mine[place - 1];
              return (
                <li key={player.id}>
                  <Headshot prospect={player} size={72} />
                  <div>
                    <h3>{player.name}</h3>
                    <p className={place < consensus ? styles.higher : styles.lower}>{Math.abs(consensus - place)} spots {place < consensus ? "higher" : "lower"}</p>
                    <p>#{place} for you, #{consensus} on our board</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h2>The board</h2>
        <ol className={styles.board}>
          {mine.map((p, i) => (
            <li key={p.id}>
              <span className={styles.place}>{i + 1}</span>
              <Headshot prospect={p} size={44} />
              <span><Link href={`/players/${p.slug}`} prefetch={false}>{p.name}</Link><span><b>{p.position}</b> {p.school}</span></span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default function ThisOrThatClient({ players, rest }: { players: GamePlayer[]; rest: Pick<Prospect, "id" | "overall_rank">[] }) {
  const [game, setGame] = useState<Game | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const waiting = useRef(false);
  const ids = players.map((p) => p.prospect.id).join();
  const count = players.length;

  // The pairs are random, so the first one is chosen in the browser.
  useEffect(() => {
    setGame(readGame(ids) ?? newGame(count));
  }, [ids, count]);

  useEffect(() => {
    if (!game) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ ids, at: Date.now(), game }));
    } catch { /* the game still works until the page is closed */ }
  }, [ids, game]);

  // Load everyone's photo once the first pair is up, so later pairs appear at once.
  const started = game !== null;
  useEffect(() => {
    if (!started) return;
    const timer = setTimeout(() => players.forEach(({ photo }) => { if (photo) new Image().src = resizedPhoto(photo, 880, 638); }), 800);
    return () => clearTimeout(timer);
  }, [started, players]);

  function pick(winner: number) {
    if (!game?.pair || waiting.current) return;
    waiting.current = true;
    const pair = game.pair;
    const loser = pair[0] === winner ? pair[1] : pair[0];
    const answers: Answer[] = [...game.answers, [winner, loser]];
    setPicked(winner);
    setTimeout(() => {
      setGame({ ...game, answers, shown: [...game.shown, pair], pair: nextPair(count, answers, game.skipped) });
      setPicked(null);
      waiting.current = false;
      if (answers.length === game.goal) window.scrollTo({ top: 0 });
    }, PAUSE_MS);
  }

  function skip() {
    if (!game?.pair || waiting.current) return;
    const skipped = [...game.skipped, game.pair];
    setGame({ ...game, skipped, pair: nextPair(count, game.answers, skipped) });
  }

  function undo() {
    const last = game?.shown.at(-1);
    if (!game || !last || waiting.current) return;
    setGame({ ...game, answers: game.answers.slice(0, -1), shown: game.shown.slice(0, -1), pair: last });
  }

  // Arrow keys pick a side. A focused card already answers to Enter and Space.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const side = e.key === "ArrowLeft" ? 0 : e.key === "ArrowRight" ? 1 : null;
      if (side === null || e.metaKey || e.ctrlKey || e.altKey || !game?.pair || game.answers.length >= game.goal) return;
      e.preventDefault();
      pick(game.pair[side]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (game && (!game.pair || game.answers.length >= game.goal)) {
    return (
      <Results
        players={players}
        rest={rest}
        game={game}
        onMore={() => { setGame({ ...game, goal: game.answers.length + MORE }); window.scrollTo({ top: 0 }); }}
        onRestart={() => { setGame(newGame(count)); window.scrollTo({ top: 0 }); }}
      />
    );
  }

  const done = game?.answers.length ?? 0;
  const goal = game?.goal ?? PICKS;
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>This or That</h1>
        <p>Who would you take? Get your own big board after {goal} picks.</p>
      </div>
      <div className={styles.progress}>
        <progress value={done} max={goal} aria-label="Picks made" />
        <span>{done} of {goal}</span>
      </div>
      <div className={styles.pair}>
        {game?.pair
          ? game.pair.map((i) => (
            <Card key={i} player={players[i]} state={picked === null ? undefined : picked === i ? "picked" : "passed"} onPick={() => pick(i)} />
          ))
          : [0, 1].map((i) => <div key={i} className={styles.card} aria-hidden="true" />)}
      </div>
      <div className={styles.under}>
        <button type="button" onClick={undo} disabled={!done}>Undo</button>
        <button type="button" onClick={skip} disabled={!game}>Too close to call</button>
      </div>
    </div>
  );
}
