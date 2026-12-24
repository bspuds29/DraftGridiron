"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import type { Prospect } from "@/types";
import styles from "./player-search.module.css";

const MAX_RESULTS = 8;

interface Props {
  label: string;
  /** Players who cannot be picked again. */
  taken: Prospect[];
  onPick: (player: Prospect) => void;
  /** Escape, for a search that opened on request. */
  onCancel?: () => void;
  className?: string;
}

export default function PlayerSearch({ label, taken, onPick, onCancel, className = "" }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = words.length
    ? SEED_PROSPECTS.filter((p) => {
      const text = `${p.name} ${p.school} ${p.position}`.toLowerCase();
      return !taken.includes(p) && words.every((word) => text.includes(word));
    }).slice(0, MAX_RESULTS)
    : [];
  const showing = open && words.length > 0;

  function pick(player: Prospect) {
    setQuery("");
    setOpen(false);
    onPick(player);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false);
      onCancel?.();
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && results.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
    } else if (e.key === "Enter" && showing && results[active]) {
      e.preventDefault();
      pick(results[active]);
    }
  }

  return (
    <div className={`${styles.search} ${className}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        autoFocus={!!onCancel}
        placeholder="Name or school"
        value={query}
        aria-expanded={showing}
        aria-controls={`${id}-list`}
        aria-activedescendant={showing && results[active] ? `${id}-${active}` : undefined}
        onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showing && (
        <ul id={`${id}-list`} role="listbox" aria-label="Players">
          {results.map((p, i) => (
            <li
              key={p.id}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              // Keeps the field focused, so its blur does not close the list before the click.
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(p)}
            >
              <b>{p.name}</b> <span>{p.position}, {p.school}</span>
            </li>
          ))}
          {!results.length && <li className={styles.none}>No player found</li>}
        </ul>
      )}
    </div>
  );
}
