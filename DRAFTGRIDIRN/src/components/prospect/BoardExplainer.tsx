"use client";

import Link from "next/link";
import { useRef } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { BOARD_SOURCES } from "@/lib/prospects-data";
import { formatDay } from "@/lib/utils";

/** The rules the board follows, in plain words. Keep them in step with scripts/refresh-class.mjs. */
const RULES: [title: string, text: string][] = [
  ["Every board gets a say", "A player's rank is an average of where the boards have them. Spots near the top count for more, so the gap between 1 and 5 matters more than the gap between 101 and 105."],
  ["Newer boards count more", "A board that is three weeks old counts half as much as one from today. After 45 days it is left out until it is updated."],
  ["One board can't swing it", "If one board is far from the rest on a player, its pull is limited."],
  ["Two boards minimum", "A player has to be on at least two boards to be listed here. A board that leaves a player out counts as ranking them just below its last spot."],
  ["Returning players come off", "Once a player announces they are going back to school, they are removed."],
];

export default function BoardExplainer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="text-base md:text-[15px] font-semibold underline underline-offset-4 py-1.5"
        style={{ color: "var(--accent)" }}
      >
        How this board was built
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="board-explainer-title"
        // The box itself is filled by its content, so a click on the dialog element is on the backdrop.
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        className="m-auto w-[calc(100%-32px)] max-w-[600px] max-h-[85dvh] overflow-y-auto overscroll-contain rounded-xl backdrop:bg-black/70"
        style={{ background: "var(--panel)", color: "var(--text)", border: "1px solid var(--border)" }}
      >
        <div className="p-5 md:p-7 text-base leading-normal">
          <div className="flex items-start justify-between gap-4">
            <h2 id="board-explainer-title" className="text-xl font-black leading-tight" style={{ fontFamily: "var(--font-orbitron, monospace)" }}>
              How this board was built
            </h2>
            <button type="button" onClick={close} aria-label="Close" className="icon-button flex flex-shrink-0">
              <CloseIcon size={16} />
            </button>
          </div>

          <p className="mt-3" style={{ color: "var(--text2)" }}>
            This is a consensus board. It combines {BOARD_SOURCES.boards} public big boards into one ranking, so it shows
            where a player stands across all of them, not one person&apos;s opinion.
          </p>

          <h3 className="mt-6 text-lg font-bold">The boards</h3>
          <ul className="mt-1">
            {BOARD_SOURCES.list.map(({ name, url, updated }) => (
              <li key={name} className="flex items-baseline justify-between gap-4 py-1">
                <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline underline-offset-4" style={{ color: "var(--accent)" }}>
                  {name}
                </a>
                <span className="text-base whitespace-nowrap" style={{ color: "var(--text2)" }}>{formatDay(updated)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-base" style={{ color: "var(--text2)" }}>
            The date is when that board was last updated. Some of them already combine several boards themselves.
          </p>

          <h3 className="mt-6 text-lg font-bold">How they become one ranking</h3>
          <dl className="mt-1">
            {RULES.map(([title, text]) => (
              <div key={title} className="py-1.5">
                <dt className="font-semibold">{title}</dt>
                <dd style={{ color: "var(--text2)" }}>{text}</dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-6 text-lg font-bold">Grades and rounds</h3>
          <p className="mt-1" style={{ color: "var(--text2)" }}>
            The grade and projected round come straight from a player&apos;s rank here. They are not separate scouting grades.
          </p>

          <h3 className="mt-6 text-lg font-bold">How good was last year&apos;s?</h3>
          <p className="mt-1" style={{ color: "var(--text2)" }}>
            We checked our 2026 board against the real draft, misses included.{" "}
            <Link href="/how-we-did" className="font-semibold underline underline-offset-4" style={{ color: "var(--accent)" }}>See how we did</Link>
          </p>

          <h3 className="mt-6 text-lg font-bold">Updates</h3>
          <p className="mt-1" style={{ color: "var(--text2)" }}>
            The board checks for changes every Tuesday, and every day from February 20 through the end of April. It last
            changed on {formatDay(BOARD_SOURCES.refreshed)}.
          </p>
        </div>
      </dialog>
    </>
  );
}
