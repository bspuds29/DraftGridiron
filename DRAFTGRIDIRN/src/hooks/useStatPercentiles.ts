"use client";

import { useEffect, useState } from "react";
import type { PlayerStats } from "@/app/players/[slug]/StatsTab";
import { getStatPercentiles, type StatPercentiles } from "@/lib/percentiles";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import type { Prospect } from "@/types";

type Stats = Record<string, PlayerStats>;

/** Percentiles for a prospect in the current class. The stats file is large, so it loads on first use. */
export function useStatPercentiles(prospect: Prospect | null): StatPercentiles {
  const [stats, setStats] = useState<Stats | "failed" | null>(null);
  const wanted = prospect !== null;

  useEffect(() => {
    if (!wanted) return;
    let active = true;
    import("@/lib/college-stats").then(
      (m) => { if (active) setStats(m.STATS as unknown as Stats); },
      () => { if (active) setStats("failed"); },
    );
    return () => { active = false; };
  }, [wanted]);

  if (stats === "failed") return { metrics: [], note: "Stats could not be loaded. Refresh the page to try again." };
  if (!prospect || !stats) return { metrics: [], note: "Loading stats…" };
  return getStatPercentiles(prospect, SEED_PROSPECTS, stats);
}
