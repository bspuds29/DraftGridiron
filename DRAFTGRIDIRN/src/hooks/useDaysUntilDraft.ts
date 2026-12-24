"use client";

import { useSyncExternalStore } from "react";
import { DRAFT_DATE } from "@/lib/site";

const DAY_MS = 24 * 60 * 60 * 1000;
const subscribe = () => () => {};

/**
 * Whole days until the draft, or null once it has started. Also null during
 * server rendering, so a statically built page never shows a stale count.
 */
export function useDaysUntilDraft(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      const days = Math.ceil((new Date(`${DRAFT_DATE}T00:00:00`).getTime() - Date.now()) / DAY_MS);
      return days > 0 ? days : null;
    },
    () => null,
  );
}
