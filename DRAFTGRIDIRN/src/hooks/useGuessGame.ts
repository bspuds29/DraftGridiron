"use client";

import { useMemo, useSyncExternalStore } from "react";
import { DRAFT_YEAR } from "@/lib/site";

export const MAX_GUESSES = 6;
const KEY = `dg_guess_${DRAFT_YEAR}`;

/** One day of the game. A guess is a player id, or null when the player skipped to the next clue. */
export interface Round { answer: string; guesses: (string | null)[] }
/** By day, such as "2026-12-24". */
type Rounds = Record<string, Round>;

export const isSolved = (round: Round) => round.guesses.at(-1) === round.answer;
export const isOver = (round: Round) => isSolved(round) || round.guesses.length >= MAX_GUESSES;

/** Today where the visitor is. */
function today() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

// Used when the browser does not let the site save anything.
let unsaved = "{}";
const listeners = new Set<() => void>();

function read() {
  try {
    return localStorage.getItem(KEY) ?? unsaved;
  } catch {
    return unsaved;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab played, or the page was left open overnight.
  window.addEventListener("storage", listener);
  document.addEventListener("visibilitychange", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    document.removeEventListener("visibilitychange", listener);
  };
}

function parse(saved: string): Rounds {
  try {
    const rounds = JSON.parse(saved);
    return rounds && typeof rounds === "object" ? rounds : {};
  } catch {
    return {};
  }
}

function save(day: string, round: Round) {
  unsaved = JSON.stringify({ ...parse(read()), [day]: round });
  try {
    localStorage.setItem(KEY, unsaved);
  } catch { /* the round still works until the page is closed */ }
  listeners.forEach((listener) => listener());
}

const DAY_MS = 86_400_000;
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** Days in a row solved, up to today. Today only counts once it is over. */
function streak(rounds: Rounds, day: string) {
  let count = 0;
  for (let time = Date.parse(day); ; time -= DAY_MS) {
    const round = rounds[new Date(time).toISOString().slice(0, 10)];
    if (round && isSolved(round)) count++;
    else if (time !== Date.parse(day) || (round && isOver(round))) return count;
  }
}

/** Today's round, kept in the browser. Null while the page is still being built on the server. */
export function useGuessGame(start: string, days: string[]) {
  const day = useSyncExternalStore(subscribe, today, () => null);
  const saved = useSyncExternalStore(subscribe, read, () => "{}");
  return useMemo(() => {
    if (!day) return null;
    const rounds = parse(saved);
    const index = Math.max(0, daysBetween(start, day)) % days.length;
    // Starts over in the rare case that today's player has left the board since.
    const round = days.includes(rounds[day]?.answer) ? rounds[day] : { answer: days[index], guesses: [] };
    const over = Object.values(rounds).filter(isOver);
    return {
      day,
      round,
      played: over.length,
      solved: over.filter(isSolved).length,
      streak: streak(rounds, day),
      guess: (id: string | null) => { if (!isOver(round)) save(day, { ...round, guesses: [...round.guesses, id] }); },
    };
  }, [day, saved, start, days]);
}
