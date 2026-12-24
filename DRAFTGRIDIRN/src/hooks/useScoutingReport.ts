"use client";

import { useEffect, useState } from "react";
import { REPORTS_READY } from "@/lib/site";
import type { ScoutingReport } from "@/types";

const cache = new Map<string, ScoutingReport>();

/** Loads one prospect's scouting report on demand. Null until it arrives. */
export function useScoutingReport(prospectId: string | undefined): ScoutingReport | null {
  const [loaded, setLoaded] = useState<{ id: string; report: ScoutingReport } | null>(null);

  useEffect(() => {
    if (!REPORTS_READY || !prospectId || cache.has(prospectId)) return;
    const controller = new AbortController();
    fetch(`/api/reports/${prospectId}`, { signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<ScoutingReport>) : null))
      .then((report) => {
        if (!report) return;
        cache.set(prospectId, report);
        setLoaded({ id: prospectId, report });
      })
      .catch(() => { /* aborted or offline: the panel simply omits the report */ });
    return () => controller.abort();
  }, [prospectId]);

  if (!prospectId) return null;
  return cache.get(prospectId) ?? (loaded?.id === prospectId ? loaded.report : null);
}
