"use client";

import { useEffect, useState } from "react";
import type { PlayerStats } from "@/app/players/[slug]/SeasonStats";
import type { ProfileData } from "@/lib/percentiles";

export interface CollegeData {
  stats: Record<string, PlayerStats>;
  profiles: Record<string, ProfileData>;
}

/** Stats and profiles of the whole class. They are large, so they load once `wanted` is true. */
export function useCollegeData(wanted: boolean): CollegeData | "failed" | null {
  const [data, setData] = useState<CollegeData | "failed" | null>(null);

  useEffect(() => {
    if (!wanted) return;
    let active = true;
    import("@/lib/college-stats").then(
      (m) => { if (active) setData({ stats: m.STATS as unknown as CollegeData["stats"], profiles: m.PROFILES }); },
      () => { if (active) setData("failed"); },
    );
    return () => { active = false; };
  }, [wanted]);

  return data;
}
