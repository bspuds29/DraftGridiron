"use client";

import { useEffect, useMemo, useState } from "react";
import type { PlayerStats } from "@/app/players/[slug]/SeasonStats";
import { getPlayerPercentiles, type PlayerPercentiles, type ProfileData } from "@/lib/percentiles";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import type { Prospect } from "@/types";

interface Data {
  stats: Record<string, PlayerStats>;
  profiles: Record<string, ProfileData>;
}

const empty = (profileNote: string): PlayerPercentiles => ({ profile: [], profileNote, stats: [], statsNote: "" });

/** Percentiles for a prospect in the current class. The data is large, so it loads on first use. */
export function usePlayerPercentiles(prospect: Prospect | null): PlayerPercentiles {
  const [data, setData] = useState<Data | "failed" | null>(null);
  const wanted = prospect !== null;

  useEffect(() => {
    if (!wanted) return;
    let active = true;
    import("@/lib/college-stats").then(
      (m) => { if (active) setData({ stats: m.STATS as unknown as Data["stats"], profiles: m.PROFILES }); },
      () => { if (active) setData("failed"); },
    );
    return () => { active = false; };
  }, [wanted]);

  return useMemo(() => {
    if (data === "failed") return empty("Player data could not be loaded. Refresh the page to try again.");
    if (!prospect || !data) return empty("Loading…");
    return getPlayerPercentiles(prospect, SEED_PROSPECTS, data.stats, data.profiles);
  }, [prospect, data]);
}
