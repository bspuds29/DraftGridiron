"use client";

import { useSyncExternalStore } from "react";
import { HOUR_MS } from "@/lib/game-time";

function onReturn(update: () => void) {
  document.addEventListener("visibilitychange", update);
  return () => document.removeEventListener("visibilitychange", update);
}

/** The hour it is now, or 0 while the page is made on the server, which cannot know when it will be read. */
export const useHour = () => useSyncExternalStore(onReturn, () => Math.floor(Date.now() / HOUR_MS), () => 0);
