"use client";

import { useMemo } from "react";
import { getPlayerPercentiles, type PlayerPercentiles } from "@/lib/percentiles";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import type { Prospect } from "@/types";
import { useCollegeData } from "./useCollegeData";

const empty = (profileNote: string): PlayerPercentiles => ({ profile: [], profileNote, stats: [], statsNote: "" });

/** Percentiles for a prospect in the current class. The data is large, so it loads on first use. */
export function usePlayerPercentiles(prospect: Prospect | null): PlayerPercentiles {
  const data = useCollegeData(prospect !== null);

  return useMemo(() => {
    if (data === "failed") return empty("Player data could not be loaded. Refresh the page to try again.");
    if (!prospect || !data) return empty("Loading…");
    return getPlayerPercentiles(prospect, SEED_PROSPECTS, data.stats, data.profiles);
  }, [prospect, data]);
}
