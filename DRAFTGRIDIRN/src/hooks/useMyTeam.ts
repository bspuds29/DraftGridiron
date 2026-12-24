"use client";

import { useSyncExternalStore } from "react";
import { TEAM_ABBRS } from "@/lib/teams";

/** Not tied to a draft year: people keep their team. */
const KEY = "dg_team";

// Used when the browser does not let the site save anything.
let unsaved: string | null = null;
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
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Null forgets the team. */
export function setMyTeam(abbr: string | null) {
  unsaved = abbr;
  try {
    if (abbr) localStorage.setItem(KEY, abbr);
    else localStorage.removeItem(KEY);
  } catch { /* kept until the page is closed */ }
  listeners.forEach((listener) => listener());
}

/** The saved team, for code that runs once in the browser. */
export function getMyTeam(): string | null {
  const abbr = read();
  return abbr && TEAM_ABBRS.includes(abbr) ? abbr : null;
}

/** The team the visitor follows, or null when they have not picked one. */
export const useMyTeam = () => useSyncExternalStore(subscribe, getMyTeam, () => null);
