"use client";

import { setMyTeam, useMyTeam } from "@/hooks/useMyTeam";

/** Makes the team the visitor's own, or stops that. */
export default function FollowTeam({ abbr, className }: { abbr: string; className?: string }) {
  const mine = useMyTeam() === abbr;
  return (
    <button type="button" aria-pressed={mine} onClick={() => setMyTeam(mine ? null : abbr)} className={className}>
      {mine ? "This is your team" : "Make this your team"}
    </button>
  );
}
