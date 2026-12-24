"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { COLLEGE_LOGO_IDS } from "@/lib/college-logos";
import { HEADSHOTS, resizedPhoto } from "@/lib/headshots";
import type { CardInfo, Figure, SchoolColor } from "@/lib/prospect-cards";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import { formatHeight } from "@/lib/utils";
import type { Position, Prospect } from "@/types";
import styles from "./prospects.module.css";

const ALL_GROUPS: [Position, string][] = [
  ["QB", "Quarterbacks"], ["RB", "Running backs"], ["WR", "Receivers"], ["TE", "Tight ends"],
  ["OT", "Offensive tackles"], ["IOL", "Interior linemen"], ["EDGE", "Edge rushers"], ["DL", "Defensive linemen"],
  ["LB", "Linebackers"], ["CB", "Cornerbacks"], ["S", "Safeties"], ["K", "Kickers"], ["P", "Punters"], ["LS", "Long snappers"],
];
const GROUPS = ALL_GROUPS.filter(([position]) => SEED_PROSPECTS.some((p) => p.position === position));

/** The big first card and eight others fill two rows. */
const GROUP_SIZE = 9;
/** Those, and then full rows at every screen width. */
const PAGE_SIZE = GROUP_SIZE + 36;
const PAGE_STEP = 48;

/** Shorter labels for the small cards. */
const SHORT: Record<string, string> = {
  "pass yard": "yard", "pass yards": "yards", "rush yard": "yard", "rush yards": "yards",
  "pass TD": "TD", "pass TDs": "TDs", "rush TD": "TD", "rush TDs": "TDs",
  "tackle for loss": "TFL", "tackles for loss": "TFL", "pass broken up": "breakup", "passes broken up": "breakups",
  interception: "INT", interceptions: "INTs", "inside the 20": "inside 20", longest: "long",
};

function shortFigure([value, label]: Figure) {
  if (label === "height") return value;
  if (label === "pounds") return `${value} lbs`;
  return `${value} ${SHORT[label] ?? label}`;
}

interface CardProps {
  prospect: Prospect;
  info: CardInfo;
  school?: SchoolColor;
  /** The number on the card: overall rank, or rank at the position. */
  rank?: number;
  lead: boolean;
  showPosition: boolean;
}

function ProspectCard({ prospect: p, info, school, rank, lead, showPosition }: CardProps) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const photo = HEADSHOTS[p.id];
  const logo = COLLEGE_LOGO_IDS[p.school];
  const size = [p.height_in && formatHeight(p.height_in), p.weight_lbs && `${p.weight_lbs} lbs`].filter(Boolean);
  const meta = [showPosition && p.position, p.school, ...(lead && !info.sizeOnly ? size : [])].filter(Boolean).join(", ");

  return (
    <Link
      href={`/players/${p.slug}`}
      prefetch={false}
      className={`${styles.card} ${lead ? styles.lead : ""} ${school?.light ? styles.light : ""}`}
      style={school && { background: school.color }}
    >
      <div className={styles.stage}>
        {logo && (
          <img
            src={`https://a.espncdn.com/combiner/i?img=/i/teamlogos/ncaa/500/${logo}.png&w=${lead ? 500 : 240}&h=${lead ? 500 : 240}`}
            alt=""
            loading="lazy"
            decoding="async"
            className={styles.mark}
            onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
          />
        )}
        <span className={styles.rank}>{rank}</span>
        {photo && !photoFailed ? (
          <img
            src={lead ? resizedPhoto(photo, 880, 638) : resizedPhoto(photo, 412, 300)}
            alt=""
            loading={lead ? "eager" : "lazy"}
            decoding="async"
            className={styles.face}
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <span className={styles.initials} aria-hidden="true">
            {p.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
          </span>
        )}
      </div>
      <div className={styles.plate}>
        <div className={styles.name}>{p.name}</div>
        <div className={styles.meta}>{meta}</div>
        {lead ? (
          <div className={styles.figures}>
            {info.figures.map(([value, label]) => (
              <div key={label}><b>{value}</b> <span>{label}</span></div>
            ))}
          </div>
        ) : (
          <div className={styles.line}>{info.figures.slice(0, 2).map(shortFigure).join(", ")}</div>
        )}
      </div>
    </Link>
  );
}

interface Props {
  cards: Record<string, CardInfo>;
  schools: Record<string, SchoolColor>;
}

export default function ProspectsPage({ cards, schools }: Props) {
  const [search, setSearch] = useState("");
  /** One list in board order, instead of a section for each position. */
  const [everyone, setEveryone] = useState(false);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [openGroups, setOpenGroups] = useState<Position[]>([]);
  const [current, setCurrent] = useState<Position>(GROUPS[0][0]);
  const menu = useRef<HTMLDivElement>(null);

  // Supports links that open /players?q=name or ?view=everyone, and coming back from a player's page.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (q) setSearch(q);
    if (params.get("view") === "everyone") setEveryone(true);
  }, []);

  const query = search.trim().toLowerCase();
  const matches = SEED_PROSPECTS.filter((p) =>
    !query || p.name.toLowerCase().includes(query) || p.school.toLowerCase().includes(query));
  const groups = GROUPS.filter(([key]) => matches.some((p) => p.position === key));
  const sections = everyone ? "" : groups.map(([key]) => key).join(" ");

  // Marks the position being looked at in the menu.
  useEffect(() => {
    if (!sections) return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries.find((e) => e.isIntersecting);
      if (entry) setCurrent(entry.target.id as Position);
    }, { rootMargin: "-25% 0px -70%" });
    for (const id of sections.split(" ")) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [sections]);

  // On narrow screens the menu scrolls sideways, so bring the marked position along.
  useEffect(() => {
    const button = menu.current?.querySelector<HTMLElement>("[aria-current]");
    if (button) menu.current?.scrollTo({ left: button.offsetLeft - 16 });
  }, [current, everyone]);

  function showEveryone(next: boolean) {
    setEveryone(next);
    setShown(PAGE_SIZE);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("view", "everyone");
    else url.searchParams.delete("view");
    window.history.replaceState(null, "", url);
  }

  function jumpTo(position: Position) {
    if (everyone) flushSync(() => showEveryone(false));
    document.getElementById(position)?.scrollIntoView();
  }

  const card = (p: Prospect, lead: boolean) => (
    <ProspectCard
      key={p.id}
      prospect={p}
      info={cards[p.id]}
      school={schools[p.school]}
      rank={everyone ? p.overall_rank : p.positional_rank}
      lead={lead}
      showPosition={everyone}
    />
  );

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <h1>{DRAFT_YEAR} Prospects</h1>
          <p>Meet the {SEED_PROSPECTS.length} players in the class.</p>
        </div>
        <div className={styles.tools}>
          <div className={styles.views} role="group" aria-label="How to show the class">
            <button type="button" aria-pressed={!everyone} onClick={() => showEveryone(false)}>By position</button>
            <button type="button" aria-pressed={everyone} onClick={() => showEveryone(true)}>Everyone</button>
          </div>
          <input
            type="search"
            placeholder="Search a player or school"
            aria-label="Search a player or school"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setShown(PAGE_SIZE); }}
          />
        </div>
      </div>

      <div ref={menu} className={styles.menu} role="group" aria-label="Jump to a position">
        {groups.map(([key, name]) => (
          <button key={key} type="button" aria-current={!everyone && current === key ? "true" : undefined} onClick={() => jumpTo(key)}>
            {name}
          </button>
        ))}
      </div>

      <div className={styles.list}>
        {matches.length === 0 ? (
          <p className={styles.empty}>No player or school found for “{search.trim()}”.</p>
        ) : !everyone ? (
          groups.map(([key, name]) => {
            const group = matches.filter((p) => p.position === key);
            const open = openGroups.includes(key);
            return (
              <section key={key} id={key} aria-label={name}>
                <div className={styles.head}>
                  <h2>{name}</h2>
                  {!query && group.length > GROUP_SIZE && (
                    <button
                      type="button"
                      aria-expanded={open}
                      className={styles.more}
                      onClick={() => setOpenGroups(open ? openGroups.filter((g) => g !== key) : [...openGroups, key])}
                    >
                      {open ? "Show fewer" : `See all ${group.length}`}
                    </button>
                  )}
                </div>
                <div className={styles.grid}>
                  {(query || open ? group : group.slice(0, GROUP_SIZE)).map((p, i) => card(p, !query && i === 0))}
                </div>
              </section>
            );
          })
        ) : (
          <>
            <div className={styles.grid}>{matches.slice(0, shown).map((p, i) => card(p, !query && i === 0))}</div>
            {matches.length > shown && (
              <div className={styles.foot}>
                <button type="button" className={styles.showMore} onClick={() => setShown(shown + PAGE_STEP)}>Show more</button>
                <span>{shown} of {matches.length} players</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
