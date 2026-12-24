"use client";

import Link from "next/link";
import { useState } from "react";
import { TeamLogo, TeamMark } from "@/components/ui/Logos";
import ShareButton from "@/components/ui/ShareButton";
import type { SharedDraft, SharedPick } from "@/lib/shared-draft";
import { splitTeamName } from "@/lib/teams";
import ResultRow from "../ResultRow";
import styles from "./shared.module.css";

const TEAMS_SHOWN = 8;

/** A mock draft somebody else made. */
export default function SharedDraftView({ draft, day, lightField }: { draft: SharedDraft; day: string; lightField: boolean }) {
  const { team, teams, picks, rounds, grade } = draft;
  const everyTeam = teams.length === 32;
  const theirs = everyTeam ? [] : picks.filter((p) => teams.includes(p.teamAbbr));
  const [showAll, setShowAll] = useState(theirs.length === 0);
  const nickname = team && splitTeamName(team.name)[1];

  return (
    <div className={styles.page}>
      <header className={`${styles.hero} ${lightField ? styles.light : ""}`} style={team ? { background: team.color } : undefined}>
        <div>
          {team && <TeamMark abbr={team.abbr} size={170} className={styles.logo} />}
          <div className={styles.intro}>
            <h1>{draft.title}</h1>
            <p>{rounds} {rounds === 1 ? "round" : "rounds"}, shared {day}</p>
            {!team && !everyTeam && (
              <p className={styles.teams}>
                Picking for {teams.slice(0, TEAMS_SHOWN).map((abbr) => <TeamLogo key={abbr} abbr={abbr} size={36} />)}
                {teams.length > TEAMS_SHOWN && `and ${teams.length - TEAMS_SHOWN} more`}
              </p>
            )}
            <Link href={team ? `/mock?team=${team.abbr}` : "/mock"} className={styles.start}>
              Make your own{nickname ? ` ${nickname}` : ""} draft
            </Link>
          </div>
          {grade && <p className={styles.grade}><b>{grade}</b> Draft grade</p>}
        </div>
      </header>

      <div className={styles.body}>
        <div className={styles.controls}>
          {theirs.length > 0 && (
            <div className="segmented" role="group" aria-label="Picks to show">
              <button type="button" aria-pressed={!showAll} onClick={() => setShowAll(false)}>{nickname ?? "Their"} picks</button>
              <button type="button" aria-pressed={showAll} onClick={() => setShowAll(true)}>All picks</button>
            </div>
          )}
          <ShareButton title={`${draft.title} | Draft Gridiron`} className={styles.share} />
        </div>

        {showAll ? (
          Array.from({ length: rounds }, (_, i) => i + 1).map((round) => (
            <section key={round}>
              <h2>Round {round}</h2>
              {picks.filter((p) => p.round === round).map((p) => (
                <ResultRow key={p.pick} pick={p} showTeam mine={theirs.includes(p)} linked />
              ))}
            </section>
          ))
        ) : (
          theirs.map((p: SharedPick) => <ResultRow key={p.pick} pick={p} showTeam={!team} grade={p.grade} detailed linked />)
        )}
      </div>
    </div>
  );
}
