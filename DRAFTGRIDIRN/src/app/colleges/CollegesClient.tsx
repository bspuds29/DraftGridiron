"use client";

import { useState } from "react";
import type { CollegeSummary } from "@/lib/colleges";
import { DRAFT_YEAR } from "@/lib/site";
import CollegeCard from "./CollegeCard";
import styles from "./colleges.module.css";

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]/g, "");

export default function CollegesClient({ colleges }: { colleges: CollegeSummary[] }) {
  const [byConference, setByConference] = useState(false);
  const [search, setSearch] = useState("");
  const wanted = plain(search).trim();
  const shown = wanted ? colleges.filter((c) => plain(`${c.name} ${c.nickname ?? ""}`).includes(wanted)) : colleges;
  const grid = (list: CollegeSummary[]) => <div className={styles.grid}>{list.map((c) => <CollegeCard key={c.slug} college={c} />)}</div>;
  const count = (list: CollegeSummary[]) => list.reduce((sum, c) => sum + c.players, 0);
  const conferences = [...Map.groupBy(shown, (c) => c.conference ?? "Other")].sort(([, a], [, b]) => count(b) - count(a));

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div>
          <h1>{DRAFT_YEAR} Colleges</h1>
          <p>{colleges.length} colleges have a player on our board. Pick one to see its prospects and past drafts.</p>
        </div>
        <div className={styles.tools}>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a college" aria-label="Find a college" autoComplete="off" />
          <div className="segmented" role="group" aria-label="Order of the colleges">
            <button type="button" aria-pressed={!byConference} onClick={() => setByConference(false)}>Most prospects</button>
            <button type="button" aria-pressed={byConference} onClick={() => setByConference(true)}>By conference</button>
          </div>
        </div>
      </div>
      {shown.length === 0 && <p className={styles.none} role="status">No college on our board matches &quot;{search.trim()}&quot;.</p>}
      {byConference
        ? conferences.map(([name, list]) => <section key={name}><h2>{name}</h2>{grid(list)}</section>)
        : <section>{grid(shown)}</section>}
    </div>
  );
}
