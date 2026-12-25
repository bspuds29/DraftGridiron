import Link from "next/link";
import RadarChart from "@/components/charts/RadarChart";
import FollowStar from "@/components/prospect/FollowStar";
import ProspectNotes from "@/components/prospect/ProspectNotes";
import RankRange, { RankRangeKey } from "@/components/prospect/RankRange";
import Facts, { type Fact } from "@/components/ui/Facts";
import ShareButton from "@/components/ui/ShareButton";
import { GROUP_NAMES, type Percentile } from "@/lib/percentiles";
import { collegePath } from "@/lib/colleges";
import type { getPlayerPage } from "@/lib/player-pages";
import { entryLine } from "@/lib/draft-status";
import { COMBINE_NOTE } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import { TEAM_NAMES } from "@/lib/teams";
import { formatBroadJump, formatForty, formatHeight, formatMeasurement, formatRAS } from "@/lib/utils";
import type { Prospect, RoundProjection } from "@/types";
import HeroPhoto from "./HeroPhoto";
import PastDraftComparisons from "./PastDraftComparisons";
import SeasonStats from "./SeasonStats";
import styles from "@/styles/profile.module.css";

const PROJECTIONS: Record<RoundProjection, Fact> = {
  R1: ["Round 1", "projected"],
  R2: ["Round 2", "projected"],
  R3: ["Round 3", "projected"],
  "R4-7": ["Rounds 4-7", "projected"],
  UDFA: ["Undrafted", "projected"],
};

/** A shape needs three corners; with fewer parts only the bars are shown. */
const MIN_CORNERS = 3;

/** Combine results, leaving out whatever has not been measured. */
function measurements(p: Prospect): Fact[] {
  const inches = (v?: number) => v && `${v}"`;
  const all: [string | number | false | undefined, string][] = [
    [!p.listed_size && p.height_in && formatHeight(p.height_in), "height"],
    [!p.listed_size && p.weight_lbs, "pounds"],
    [p.forty_time && formatForty(p.forty_time), "40-yard dash"],
    [inches(p.vertical_in), "vertical"],
    [p.broad_jump_in && formatBroadJump(p.broad_jump_in), "broad jump"],
    [p.bench_press, "bench reps"],
    [p.three_cone && formatForty(p.three_cone), "3-cone"],
    [p.shuttle && formatForty(p.shuttle), "shuttle"],
    [p.hand_size_raw && formatMeasurement(p.hand_size_raw), "hand"],
    [p.arm_length_raw && formatMeasurement(p.arm_length_raw), "arm"],
    [p.wingspan_raw && formatMeasurement(p.wingspan_raw), "wingspan"],
    [p.ras_score && formatRAS(p.ras_score), "athletic score out of 10"],
  ];
  return all.flatMap(([value, label]): Fact[] => (value ? [[String(value), label]] : []));
}

function Bars({ items }: { items: Percentile[] }) {
  return (
    <ul className={styles.bars}>
      {items.map(({ label, detail, value }) => (
        <li key={label}>
          <span className={styles.barLabel}><b>{label}</b> {detail}</span>
          <span className={styles.barValue}>{value}</span>
          <span className={styles.bar} aria-hidden="true"><i style={{ width: `${value}%` }} /></span>
        </li>
      ))}
    </ul>
  );
}

export default function ProspectProfile({
  prospect: p, report, stats, percentiles, matches, headshot, result, card, school, spread,
}: NonNullable<ReturnType<typeof getPlayerPage>>) {
  const isPastClass = p.draft_year !== DRAFT_YEAR;
  const season = (p.draft_year ?? DRAFT_YEAR) - 1;
  const [first, ...rest] = p.name.split(" ");
  const last = rest.join(" ");
  const size = card.sizeOnly ? [] : [p.height_in && formatHeight(p.height_in), p.weight_lbs && `${p.weight_lbs} lbs`].filter(Boolean);

  const facts: Fact[] = [
    ...(result ? [[`Pick ${result.pick}`, `round ${result.round}, ${TEAM_NAMES[result.team]}`] as Fact] : []),
    [`#${p.overall_rank}`, isPastClass ? "on our board" : "overall"],
    ...(p.positional_rank ? [[`#${p.positional_rank}`, `among ${GROUP_NAMES[p.position]}`] as Fact] : []),
    ...(!isPastClass && p.round_projection ? [PROJECTIONS[p.round_projection]] : []),
    [String(p.composite_grade), "grade"],
  ];
  const { profile, profileNote, stats: ranked, statsNote } = percentiles;
  const entry = entryLine(p);
  const college = collegePath(p.school);
  const combine = measurements(p);
  const combineNote = isPastClass ? null : COMBINE_NOTE;
  const evaluations: [string, string | undefined][] = [
    ["Summary", report?.summary],
    ["Offense", report?.offensive_summary],
    ["Defense", report?.defensive_summary],
    ["Risks", report?.risk_factors],
  ];

  return (
    <div className={styles.page}>
      <div className={styles.links}>
        <Link href="/">← Big Board</Link>
        <span>
          {!isPastClass && <FollowStar player={{ id: p.id, name: p.name }} labeled />}
          {!isPastClass && <Link href={`/compare?ids=${p.id}`}>Compare</Link>}
          <ShareButton title={`${p.name} | Draft Gridiron`} />
        </span>
      </div>

      <header className={`${styles.hero} ${school?.light ? styles.light : ""}`} style={school ? { background: school.color } : undefined}>
        <div className={styles.heroInner}>
          <div className={styles.intro}>
            <h1><span>{first}</span> {last}</h1>
            <p>{p.position}, {college ? <Link href={college} prefetch={false} className={styles.college}>{p.school}</Link> : p.school}{size.map((part) => `, ${part}`)}</p>
            {entry && <p className={styles.entry}><Link href="/declarations" prefetch={false}>{entry}</Link></p>}
            <Facts items={facts} className={styles.facts} />
          </div>
          <HeroPhoto name={p.name} school={p.school} photo={headshot} />
        </div>
      </header>

      <div className={styles.body}>
        {p.absence && (
          <p className={styles.absence}>{p.absence.text} <a href={p.absence.url} target="_blank" rel="noopener noreferrer">Read the report on {p.absence.source}</a></p>
        )}
        <div className={styles.lead}>
          {card.figures.length > 0 && (
            <section>
              <h2>{card.sizeOnly ? "Size" : `${season} season`}</h2>
              <Facts items={card.figures} className={styles.figures} />
            </section>
          )}
          {spread && (
            <section>
              <h2>On {p.boards} boards</h2>
              {spread.high === spread.low ? (
                <p className={styles.note}>Every board has {p.name} at #{spread.high}.</p>
              ) : (
                <>
                  <RankRange rank={p.overall_rank} spread={spread} />
                  <div className={styles.key}><RankRangeKey /></div>
                </>
              )}
            </section>
          )}
        </div>

        <section>
          <h2>Against the other {GROUP_NAMES[p.position]}</h2>
          <p className={styles.note}>{profileNote}</p>
          {profile.length > 0 && (
            <div className={profile.length >= MIN_CORNERS ? styles.graph : undefined}>
              {profile.length >= MIN_CORNERS && <div className={`${styles.radar} ${profile.length === 3 ? styles.triangle : ""}`}><RadarChart metrics={profile} size={380} color="var(--accent)" /></div>}
              <Bars items={profile} />
            </div>
          )}
        </section>

        <section>
          <h2>College stats</h2>
          <SeasonStats stats={stats} position={p.position} />
          {ranked.length > 0 && <h3>How the {season} numbers rank</h3>}
          {!(p.absence && !ranked.length) && <p className={styles.note}>{statsNote}</p>}
          {ranked.length > 0 && <div className={styles.wide}><Bars items={ranked} /></div>}
        </section>

        {(combine.length > 0 || combineNote) && (
          <section>
            <h2>Combine results</h2>
            {combineNote ? <p className={styles.note}>{combineNote}</p> : <Facts items={combine} className={styles.combine} />}
          </section>
        )}

        {matches.length > 0 && (
          <section>
            <h2>Past players with similar results</h2>
            <PastDraftComparisons prospect={p} matches={matches} />
          </section>
        )}

        <div className={styles.close}>
          <section>
            <h2>Scouting report</h2>
            {p.player_comp && <p className={styles.comp}>Plays like <b>{p.player_comp}</b></p>}
            {report ? (
              evaluations.map(([title, text]) => text && (
                <div key={title} className={styles.report}><h3>{title}</h3><p>{text}</p></div>
              ))
            ) : (
              <p className={styles.note}>{isPastClass ? "No scouting report was written for this player." : "Coming soon!"}</p>
            )}
          </section>
          <div className={styles.notes}><ProspectNotes prospectId={p.id} prospectName={p.name} /></div>
        </div>
      </div>
    </div>
  );
}
