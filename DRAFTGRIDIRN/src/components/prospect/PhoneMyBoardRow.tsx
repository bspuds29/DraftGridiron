"use client";

import Headshot from "@/components/ui/Headshot";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/ui/icons";
import type { Prospect } from "@/types";

interface Props {
  prospect: Prospect;
  /** Place on my board, starting at 1. */
  place: number;
  last: number;
  onMove: (place: number) => void;
  onOpen: () => void;
}

/** A row of my board for touch screens, where rows cannot be dragged: arrows, or type a new place. */
export default function PhoneMyBoardRow({ prospect: p, place, last, onMove, onOpen }: Props) {
  function commit(input: HTMLInputElement) {
    const wanted = Math.min(last, Math.max(1, Math.round(Number(input.value)) || place));
    input.value = String(place);
    if (wanted !== place) onMove(wanted);
  }

  return (
    <div className="flex items-center gap-3 border-b py-2 pl-3 pr-2" style={{ borderColor: "var(--border)" }}>
      <input
        // A new place starts the field afresh with the new number.
        key={place}
        type="text"
        inputMode="numeric"
        enterKeyHint="done"
        aria-label={`Place of ${p.name}`}
        defaultValue={place}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={(e) => commit(e.currentTarget)}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        className="h-11 w-12 flex-shrink-0 rounded-lg text-center text-xl font-bold"
        style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)" }}
      />
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <Headshot prospect={p} size={44} />
        <span className="min-w-0 leading-tight">
          <b className="block truncate text-[19px] font-bold">{p.name}</b>
          <span className="block truncate text-base" style={{ color: "var(--text2)" }}>{p.position}, {p.overall_rank === place ? p.school : `Big Board #${p.overall_rank}`}</span>
        </span>
      </button>
      <div className="flex flex-shrink-0">
        <button type="button" disabled={place === 1} aria-label={`Move ${p.name} up`} onClick={() => onMove(place - 1)} className="flex h-11 w-10 items-center justify-center disabled:opacity-25">
          <ChevronUpIcon size={22} />
        </button>
        <button type="button" disabled={place === last} aria-label={`Move ${p.name} down`} onClick={() => onMove(place + 1)} className="flex h-11 w-10 items-center justify-center disabled:opacity-25">
          <ChevronDownIcon size={22} />
        </button>
      </div>
    </div>
  );
}
