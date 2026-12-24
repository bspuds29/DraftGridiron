"use client";

import { useState } from "react";
import TeamCard from "@/components/ui/TeamCard";
import { useMyTeam } from "@/hooks/useMyTeam";
import { DRAFT_YEAR } from "@/lib/site";
import type { TeamSummary } from "@/lib/team-pages";
import { AFC_DIVS, NFC_DIVS } from "@/lib/teams";
import { formatDay } from "@/lib/utils";
import styles from "./teams.module.css";

const DIVISIONS = [...AFC_DIVS, ...NFC_DIVS].map(({ div }) => div);

export default function TeamsPage({ teams, updated }: { teams: TeamSummary[]; updated: string }) {
  const [byPick, setByPick] = useState(false);
  const myTeam = useMyTeam();
  const mine = teams.find((team) => team.abbr === myTeam);
  const grid = (shown: TeamSummary[]) => <div className={styles.grid}>{shown.map((team) => <TeamCard key={team.abbr} team={team} />)}</div>;

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <h1>{DRAFT_YEAR} Teams</h1>
          <p>Picks if the season ended today, updated {formatDay(updated)}.</p>
        </div>
        <div className="segmented" role="group" aria-label="Order of the teams">
          <button type="button" aria-pressed={!byPick} onClick={() => setByPick(false)}>By division</button>
          <button type="button" aria-pressed={byPick} onClick={() => setByPick(true)}>By first pick</button>
        </div>
      </div>
      {mine && <section><h2>Your team</h2>{grid([mine])}</section>}
      {byPick
        ? <section>{grid(teams.toSorted((a, b) => a.first.pick - b.first.pick))}</section>
        : DIVISIONS.map((division) => (
          <section key={division}>
            <h2>{division}</h2>
            {grid(teams.filter((team) => team.division === division))}
          </section>
        ))}
    </div>
  );
}
