import Facts from "@/components/ui/Facts";
import { CollegeLogo } from "@/components/ui/Logos";
import { GROUP_NAMES } from "@/lib/percentiles";
import type { getTeamHistory } from "@/lib/team-history";
import styles from "./team-history.module.css";

const listed = (items: string[]) => new Intl.ListFormat("en-US").format(items);
const times = (count: number) => (count === 1 ? "time" : "times");
const upper = (text: string) => text[0].toUpperCase() + text.slice(1);

/** The last ten drafts: first-round picks, positions and trades. */
export default function TeamHistory({ history: h, nick }: { history: ReturnType<typeof getTeamHistory>; nick: string }) {
  const most = h.counts[0].count;
  const top = h.counts.filter((c) => c.count === most);
  const never = h.counts.filter((c) => c.count === 0);
  const scale = Math.max(most, ...h.counts.map((c) => c.average));
  const percent = (value: number) => `${(value / scale) * 100}%`;

  return (
    <div className={styles.columns}>
      <div>
        <h3>First-round picks</h3>
        <ol className={styles.firsts}>
          {h.years.map(({ year, picks }) => (
            <li key={year}>
              <b className={styles.year}>{year}</b>
              {picks.length === 0 ? <p className={styles.none}>No first-round pick</p> : (
                <ul>
                  {picks.map((p) => (
                    <li key={p.pick}>
                      <span className={styles.pick}>#{p.pick}</span>
                      <CollegeLogo school={p.school} size={36} />
                      <span className={styles.who}><b>{p.name}</b><span>{p.position}, {p.school}</span></span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h3>Positions they take</h3>
        <p className={styles.note}>
          The {nick} made {h.total} picks in rounds 1 to {h.rounds}. {top.length === 1
            ? `They took ${GROUP_NAMES[top[0].position]} the most, with ${most}.`
            : `They took ${listed(top.map((c) => GROUP_NAMES[c.position]))} the most, with ${most} each.`}
          {never.length > 0 && ` They took no ${new Intl.ListFormat("en-US", { type: "disjunction" }).format(never.map((c) => GROUP_NAMES[c.position]))}.`}
        </p>
        <ul className={styles.bars}>
          {h.counts.map(({ position, count, average }) => (
            <li key={position}>
              <span>{upper(GROUP_NAMES[position])}</span>
              <span className={styles.track} aria-hidden="true">
                <i style={{ width: percent(count) }} />
                <em style={{ left: percent(average) }} />
              </span>
              <b>{count}</b>
              <span className="sr-only">, an average team took {average.toFixed(1)}</span>
            </li>
          ))}
        </ul>
        <p className={styles.key}><i aria-hidden="true" /> An average team</p>

        <h3 className={styles.next}>Trading up and down</h3>
        <Facts items={[[String(h.up), `${times(h.up)} up`], [String(h.down), `${times(h.down)} down`]]} className={styles.moves} />
        <p className={styles.note}>
          An average team did each about {Math.round(h.averageMoves)} times. This counts trades of only picks, made in the
          year of the draft. Trades that included a player are left out.
        </p>
      </div>
    </div>
  );
}
