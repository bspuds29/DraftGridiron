import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProspectCard from "@/components/prospect/ProspectCard";
import Facts, { type Fact } from "@/components/ui/Facts";
import { TeamLogo } from "@/components/ui/Logos";
import ShareButton from "@/components/ui/ShareButton";
import { COLLEGE_SLUGS, getCollegePage } from "@/lib/colleges";
import { DECISIONS } from "@/lib/declarations";
import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import { splitTeamName, TEAM_NAMES, TEAMS, teamSlug } from "@/lib/teams";
import page from "@/styles/profile.module.css";
import CollegeCard from "../CollegeCard";
import styles from "../colleges.module.css";
import NextGame from "./NextGame";

interface Props {
  params: Promise<{ slug: string }>;
}

type College = NonNullable<ReturnType<typeof getCollegePage>>;
type First = College["history"]["firsts"][number];

export const dynamicParams = false;

export function generateStaticParams() {
  return COLLEGE_SLUGS.map((slug) => ({ slug }));
}

const many = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = getCollegePage((await params).slug);
  if (!data) return { title: "College Not Found" };
  const { summary: { name, slug, players, best }, history } = data;
  const past = history.total > 0 ? ` ${name} had ${many(history.total, "player")} drafted from ${history.first} to ${history.last}.` : "";
  return pageMetadata({
    title: best ? `${name} ${DRAFT_YEAR} NFL Draft Prospects` : `${name} NFL Draft Picks`,
    description: best
      ? `${name} has ${many(players, "player")} on our ${DRAFT_YEAR} NFL Draft big board, led by ${best.name} at #${best.overall_rank}.${past}`
      : past.trim(),
    path: `/colleges/${slug}`,
    keywords: [`${name} NFL Draft Prospects ${DRAFT_YEAR}`, `${name} NFL Draft Picks`, `${name} First Round Picks`],
  });
}

/** First-round picks shown before the button for the rest. */
const SHOWN = 10;

function Firsts({ picks }: { picks: First[] }) {
  return (
    <ul className={styles.firsts}>
      {picks.map((p) => {
        const team = TEAMS.find((t) => t.abbr === p.team)!;
        return (
          <li key={`${p.year}-${p.pick}`}>
            <span className={styles.when}><b>#{p.pick}</b> {p.year}</span>
            <TeamLogo abbr={p.team} size={36} />
            <span className={styles.who}>
              <b>{p.name}</b>
              <span>{p.position}, <Link href={`/teams/${teamSlug(team)}`} prefetch={false}>{splitTeamName(TEAM_NAMES[p.team])[1]}</Link></span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default async function CollegePage({ params }: Props) {
  const data = getCollegePage((await params).slug);
  if (!data) notFound();
  const { summary: c, players, returning, games, history: h, neighbors } = data;
  const top = players.filter(({ prospect }) => prospect.overall_rank <= 100).length;
  const most = Math.max(...h.years.map((y) => y.count));
  const facts: Fact[] = [
    ...(c.best ? [[String(c.players), c.players === 1 ? `${DRAFT_YEAR} prospect` : `${DRAFT_YEAR} prospects`], [`#${c.best.overall_rank}`, "best rank"]] as Fact[] : []),
    ...(top ? [[String(top), "in our top 100"] as Fact] : []),
    ...(h.total ? [[String(h.total), "drafted in 10 years"] as Fact] : []),
  ];

  return (
    <div className={page.page}>
      <div className={page.links}>
        <Link href="/colleges">← All colleges</Link>
        <span><ShareButton title={`${c.name} | Draft Gridiron`} /></span>
      </div>

      <header className={`${page.hero} ${c.light ? page.light : ""}`} style={{ background: c.color }}>
        <div className={`${page.heroInner} ${styles.hero}`}>
          <div className={page.intro}>
            <h1>{c.name}</h1>
            {c.conference && <p>{c.conference}</p>}
            <Facts items={facts} className={page.facts} />
          </div>
          {c.logo && <span className={`${styles.disc} ${styles.big}`}><img src={c.logo.replaceAll("=200", "=500")} alt="" width={240} height={240} /></span>}
        </div>
      </header>

      <div className={page.body}>
        <NextGame games={games} className={styles.game} />

        <section>
          <h2>{DRAFT_YEAR} prospects</h2>
          {players.length > 0 ? (
            <>
              <p className={page.note}>The number on a card is the player&apos;s overall rank on our board.</p>
              <div className={styles.players}>
                {players.map(({ prospect, ...card }) => (
                  <ProspectCard key={prospect.id} prospect={prospect} {...card} rank={prospect.overall_rank} showPosition />
                ))}
              </div>
            </>
          ) : <p className={page.note}>No one from {c.name} is on our board right now.</p>}
        </section>

        {returning.length > 0 && (
          <section>
            <h2>Going back to school</h2>
            <p className={page.note}>
              These players were on draft boards but are staying in college, according to <a href={DECISIONS.source.url} target="_blank" rel="noopener noreferrer" className={styles.link}>{DECISIONS.source.name}</a>.
            </p>
            <ul className={styles.returning}>
              {returning.map((p) => <li key={p.name}><b>{p.name}</b> {p.position}</li>)}
            </ul>
          </section>
        )}

        {h.total > 0 && (
          <section>
            <h2>The last {h.years.length} drafts</h2>
            <p className={page.note}>
              NFL teams drafted {many(h.total, "player")} from {c.name} between {h.first} and {h.last}.
              {h.place === 1 && " No college had more."}
              {h.place > 1 && h.place <= 25 && ` ${h.place === 2 ? "Only one college" : `Only ${h.place - 1} colleges`} had more.`}
            </p>
            <div className={styles.history}>
              <div>
                <h3>First-round picks</h3>
                {h.firsts.length === 0 && <p className={styles.quiet}>None in these {h.years.length} drafts.</p>}
                {h.firsts.length > 0 && <Firsts picks={h.firsts.slice(0, SHOWN)} />}
                {h.firsts.length > SHOWN && (
                  <details className={styles.more}>
                    <summary>Show {h.firsts.length - SHOWN} more</summary>
                    <Firsts picks={h.firsts.slice(SHOWN)} />
                  </details>
                )}
              </div>
              <div>
                <h3>Players drafted each year</h3>
                <ul className={styles.years}>
                  {h.years.map(({ year, count }) => (
                    <li key={year}>
                      <span>{year}</span>
                      <span aria-hidden="true"><i style={{ width: `${(count / most) * 100}%` }} /></span>
                      <b>{count}</b>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {neighbors.length > 0 && (
          <section>
            <h2>Also in the {c.conference}</h2>
            <div className={`${styles.grid} ${styles.neighbors}`}>{neighbors.map((n) => <CollegeCard key={n.slug} college={n} />)}</div>
          </section>
        )}
      </div>
    </div>
  );
}
