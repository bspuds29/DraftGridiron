"use client";

import { useSyncExternalStore } from "react";
import { DRAFT_YEAR } from "@/lib/site";

/** The name is kept too, for a player who later comes off the board. */
export interface Followed { id: string; name: string }

const KEY = `dg_follow_${DRAFT_YEAR}`;
const NOBODY: Followed[] = [];

/** Null until it has been read. The big board has a star per player, so it is read once and kept. */
let list: Followed[] | null = null;
const listeners = new Set<() => void>();

function read(): Followed[] {
  if (list) return list;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    list = Array.isArray(saved) ? saved.filter((p): p is Followed => typeof p?.id === "string" && typeof p?.name === "string") : NOBODY;
  } catch {
    list = NOBODY;
  }
  return list;
}

const announce = () => listeners.forEach((listener) => listener());

/** Another tab changed the list. */
function onStorage(e: StorageEvent) {
  if (e.key !== KEY && e.key !== null) return;
  list = null;
  announce();
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.removeEventListener("storage", onStorage);
    // Changes are not heard from here on, so look again next time.
    list = null;
  };
}

export function toggleFollow({ id, name }: Followed) {
  // Read afresh, so another tab's changes are never written over.
  try {
    if (localStorage.getItem(KEY) !== null) list = null;
  } catch { /* the list in memory is all there is */ }
  const now = read();
  list = now.some((p) => p.id === id) ? now.filter((p) => p.id !== id) : [...now, { id, name }];
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch { /* kept until the page is closed */ }
  announce();
}

/** Everyone the visitor follows, oldest first. Null while the page is made on the server. */
export const useFollowed = () => useSyncExternalStore<Followed[] | null>(subscribe, read, () => null);

export const useIsFollowed = (id: string) =>
  useSyncExternalStore(subscribe, () => read().some((p) => p.id === id), () => false);
