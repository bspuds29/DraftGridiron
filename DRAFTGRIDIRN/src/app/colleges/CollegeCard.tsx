import Link from "next/link";
import type { CollegeSummary } from "@/lib/colleges";
import styles from "./colleges.module.css";

/** A college on its own color with how many players it has and its best one, linking to its page. */
export default function CollegeCard({ college: c }: { college: CollegeSummary }) {
  return (
    <Link href={`/colleges/${c.slug}`} prefetch={false} className={`${styles.card} ${c.light ? styles.light : ""}`} style={{ background: c.color }}>
      <span className={styles.top}>
        <span className={styles.name}>{c.name}</span>
        {c.logo && <span className={styles.disc}><img src={c.logo} alt="" width={52} height={52} loading="lazy" /></span>}
      </span>
      <span className={styles.count}><b>{c.players}</b> {c.players === 1 ? "prospect" : "prospects"}</span>
      {c.best && <span className={styles.best}>#{c.best.overall_rank} {c.best.name}</span>}
    </Link>
  );
}
