import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProspectCard from "@/components/prospect/ProspectCard";
import FollowTeam from "@/components/team/FollowTeam";
import TeamHistory from "@/components/team/TeamHistory";
import Facts, { type Fact } from "@/components/ui/Facts";
import { TeamMark } from "@/components/ui/Logos";
import ShareButton from "@/components/ui/ShareButton";
import TeamCard from "@/components/ui/TeamCard";
import { pageMetadata } from "@/lib/metadata";
import { GROUP_NAMES } from "@/lib/percentiles";
import { DRAFT_YEAR } from "@/lib/site";
import { ORDER_UPDATED, type TeamPick } from "@/lib/pick-values";
import { getTeamHistory } from "@/lib/team-history";
import { getTeamPage } from "@/lib/team-pages";
import { NEEDS_UPDATED, splitTeamName, TEAM_NAMES, TEAMS, teamSlug } from "@/lib/teams";
import { formatDay } from "@/lib/utils";
import page from "@/styles/profile.module.css";
import type { Position } from "@/types";
import styles from "../teams.module.css";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return TEAMS.map((team) => ({ slug: teamSlug(team) }));
}

const nickname = (abbr: string) => splitTeamName(TEAM_NAMES[abbr])[1];
const positionName = (position: string) => {
  const name = GROUP_NAMES[position as Position];
  return name[0].toUpperCase() + name.slice(1);
};
const listed = (items: string[]) => new Intl.ListFormat("en-US").format(items);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = getTeamPage((await params).slug);
  if (!data) return { title: "Team Not Found" };
  const { team, picks } = data;
  return pageMetadata({
    title: `${team.name} ${DRAFT_YEAR} Draft Picks and Needs`,
    description: `The ${team.name} have ${picks.length} picks in the ${DRAFT_YEAR} NFL Draft, starting at #${picks[0].pick}. See their biggest needs (${team.critical.join(", ")}) and the prospects who fit.`,
    path: `/teams/${teamSlug(team)}`,
    keywords: [`${team.name} mock draft ${DRAFT_YEAR}`, `${team.name} draft picks ${DRAFT_YEAR}`, `${team.name} draft needs`],
  });
}

function Needs({ positions }: { positions: string[] }) {
  return (
    <ul>
      {positions.map((position) => (
        <li key={position}><Link href={`/players#${position}`} prefetch={false}>{positionName(position)}</Link></li>
      ))}
    </ul>
  );
}

const origin = ({ via }: TeamPick) => (via ? `from the ${nickname(via)}` : "");

export default async function TeamPage({ params }: Props) {
  const data = getTeamPage((await params).slug);
  if (!data) notFound();
  const { team, summary, picks, fits, tradedAway, later, rivals } = data;
  const [city, nick] = splitTeamName(team.name);
  const history = getTeamHistory(team.abbr);
  const early = picks.filter((p) => p.pick <= 100).length;
  const facts: Fact[] = [
    [`#${picks[0].pick}`, "first pick"],
    [String(picks.length), "picks"],
    [String(early), "in the top 100"],
  ];
  const gained = later.filter((p) => p.to === team.abbr);
  const lost = later.filter((p) => p.from === team.abbr);

  return (
    <div className={page.page}>
      <div className={page.links}>
        <Link href="/teams">← All teams</Link>
        <span><ShareButton title={`${team.name} | Draft Gridiron`} /></span>
      </div>

      <header className={`${page.hero} ${summary.light ? `${page.light} ${styles.light}` : ""}`} style={{ background: team.color }}>
        <div className={page.heroInner}>
          <div className={page.intro}>
            <h1><span>{city}</span> {nick}</h1>
            <p>{team.division}, {team.hashtag}</p>
            <Facts items={facts} className={`${page.facts} ${styles.facts}`} />
            <div className={styles.actions}>
              <Link href={`/mock?team=${team.abbr}`} className={styles.mock}>Mock draft as the {nick}</Link>
              <FollowTeam abbr={team.abbr} className={styles.follow} />
            </div>
          </div>
          <TeamMark abbr={team.abbr} size={340} className={styles.logo} />
        </div>
      </header>

      <div className={page.body}>
        <div className={page.lead}>
          <section>
            <h2>{DRAFT_YEAR} picks</h2>
            <ul className={styles.picks}>
              {picks.map((p) => <li key={p.pick}><b>#{p.pick}</b> Round {p.round} {p.via && <span className="block">{origin(p)}</span>}</li>)}
            </ul>
            {tradedAway.length > 0 && (
              <p className={styles.aside}>
                Traded away: {listed(tradedAway.map((p) => `round ${p.round} to the ${nickname(p.owner)}`))}.
              </p>
            )}
            {gained.length > 0 && (
              <p className={styles.aside}>Also coming: {listed(gained.map((p) => `the ${nickname(p.from)}' ${p.year} round ${p.round} pick`))}.</p>
            )}
            {lost.length > 0 && (
              <p className={styles.aside}>Already gone: {listed(lost.map((p) => `their ${p.year} round ${p.round} pick to the ${nickname(p.to)}`))}.</p>
            )}
            <p className={styles.aside}>
              If the season ended today, updated {formatDay(ORDER_UPDATED)}. Extra picks the NFL awards in March are not included.
            </p>
          </section>
          <section>
            <h2>What they need</h2>
            <div className={styles.needs}>
              <div><p>Most</p><Needs positions={team.critical} /></div>
              <div><p>Next</p><Needs positions={team.high} /></div>
            </div>
            <p className={styles.aside}>Combined from six published lists, updated {formatDay(NEEDS_UPDATED)}.</p>
          </section>
        </div>

        <section>
          <h2>Who could fit</h2>
          <p className={page.note}>Players at the positions the {nick} need who are ranked around each pick. The number on a card is the player&apos;s overall rank.</p>
          {fits.map(({ pick, players }) => (
            <div key={pick.pick} className={styles.fit}>
              <h3><b>#{pick.pick}</b> Round {pick.round} {origin(pick)}</h3>
              <div className={styles.grid}>
                {players.map(({ prospect, ...card }) => (
                  <ProspectCard key={prospect.id} prospect={prospect} {...card} rank={prospect.overall_rank} showPosition />
                ))}
              </div>
            </div>
          ))}
        </section>

        <section>
          <h2>The last {history.years.length} drafts</h2>
          <p className={page.note}>What the {nick} did from {history.first} to {history.last}.</p>
          <TeamHistory history={history} nick={nick} />
        </section>

        <section>
          <h2>Also in the {team.division}</h2>
          <div className={`${styles.grid} ${styles.rivals}`}>{rivals.map((rival) => <TeamCard key={rival.abbr} team={rival} />)}</div>
        </section>
      </div>
    </div>
  );
}
