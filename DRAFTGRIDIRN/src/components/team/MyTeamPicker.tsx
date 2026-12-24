"use client";

import { useRef } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { TeamLogo } from "@/components/ui/Logos";
import { setMyTeam, useMyTeam } from "@/hooks/useMyTeam";
import { splitTeamName, TEAMS } from "@/lib/teams";
import styles from "./my-team.module.css";

const BY_NICKNAME = TEAMS.map(({ abbr, name }) => ({ abbr, name: splitTeamName(name)[1] })).sort((a, b) => a.name.localeCompare(b.name));

/** A button that asks which team the visitor follows. The answer stays in this browser. */
export default function MyTeamPicker({ label, className }: { label: string; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const mine = useMyTeam();
  const choose = (abbr: string | null) => {
    dialog.current?.close();
    setMyTeam(abbr);
  };

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={className}>{label}</button>
      <dialog
        ref={dialog}
        aria-label="Pick your team"
        // The box itself is filled by its content, so a click on the dialog element is on the backdrop.
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}
        className={styles.dialog}
      >
        <div className={styles.box}>
          <div className={styles.head}>
            <h2>Pick your team</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="icon-button flex !h-11 !w-11"><CloseIcon size={16} /></button>
          </div>
          <p>You&apos;ll see its picks, needs and players who fit each time you open the Big Board.</p>
          <ul>
            {BY_NICKNAME.map(({ abbr, name }) => (
              <li key={abbr}>
                <button type="button" aria-pressed={abbr === mine} onClick={() => choose(abbr)}>
                  <TeamLogo abbr={abbr} size={44} /> {name}
                </button>
              </li>
            ))}
          </ul>
          {mine && <button type="button" onClick={() => choose(null)} className={styles.none}>Don&apos;t follow a team</button>}
        </div>
      </dialog>
    </>
  );
}
