import Link from "next/link";
import Headshot from "@/components/ui/Headshot";
import { TeamMark } from "@/components/ui/Logos";
import MyTeamPicker from "@/components/team/MyTeamPicker";
import type { MyTeamInfo } from "@/lib/team-pages";
import { splitTeamName } from "@/lib/teams";
import styles from "./my-team.module.css";

const PICKS_SHOWN = 3;

/** The visitor's own team at the top of the Big Board. */
export default function MyTeamBar({ team }: { team: MyTeamInfo }) {
  const { abbr, name, color, light, slug, critical, picks, fits } = team;
  const more = picks.length - PICKS_SHOWN;
  return (
    <section aria-label="Your team" className={`${styles.bar} ${light ? styles.light : ""}`} style={{ background: color }}>
      <div className={styles.team}>
        <TeamMark abbr={abbr} size={56} />
        <div>
          <h2><Link href={`/teams/${slug}`}>{splitTeamName(name)[1]}</Link></h2>
          <p>Picks {picks.slice(0, PICKS_SHOWN).map((p) => `#${p}`).join(", ")}{more > 0 && ` and ${more} more`}</p>
          <p>Needs {critical.join(", ")}</p>
        </div>
      </div>
      {fits.length > 0 && (
        <div className={styles.fits}>
          <p>Could fit at #{picks[0]}</p>
          <ul>
            {fits.map((p) => (
              <li key={p.id}>
                <Link href={`/players/${p.slug}`} prefetch={false}>
                  <Headshot prospect={p} size={40} />
                  <span><b>{p.name}</b> {p.position}, #{p.overall_rank}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <MyTeamPicker label="Change team" className={styles.change} />
    </section>
  );
}
