import Link from "next/link";
import { TeamMark } from "@/components/ui/Logos";
import type { TeamSummary } from "@/lib/team-pages";
import { splitTeamName } from "@/lib/teams";
import styles from "./team-card.module.css";

/** A team on its own color with its first pick and biggest needs, linking to its page. */
export default function TeamCard({ team }: { team: TeamSummary }) {
  const [city, nickname] = splitTeamName(team.name);
  return (
    <Link href={`/teams/${team.slug}`} prefetch={false} className={`${styles.card} ${team.light ? styles.light : ""}`} style={{ background: team.color }}>
      <TeamMark abbr={team.abbr} size={92} className={styles.mark} />
      <span className={styles.name}><span>{city}</span> {nickname}</span>
      <span className={styles.pick}>First pick <b>#{team.first.pick}</b></span>
      <span className={styles.needs}>Needs {team.critical.join(", ")}</span>
    </Link>
  );
}
