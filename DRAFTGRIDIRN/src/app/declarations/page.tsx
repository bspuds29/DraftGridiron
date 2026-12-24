import { DEADLINE, DECISIONS, NFL_CALENDAR, RETURNING, TITLE_GAME_DEADLINE } from "@/lib/declarations";
import { formatMonthDay } from "@/lib/draft-status";
import { pageMetadata } from "@/lib/metadata";
import { getSchoolColors } from "@/lib/prospect-cards";
import { DRAFT_YEAR } from "@/lib/site";
import DeclarationsClient from "./DeclarationsClient";
import styles from "./declarations.module.css";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Declarations: Who's In and Who's Going Back`,
  description:
    `Which college players have declared for the ${DRAFT_YEAR} NFL Draft, who is going back to school, and which top prospects have not announced a decision yet.`,
  path: "/declarations",
  keywords: [
    `${DRAFT_YEAR} NFL Draft Declarations`,
    "NFL Draft Underclassmen Tracker",
    "Who Declared for the NFL Draft",
    "Players Returning to School",
  ],
});

export default function Page() {
  return (
    <div className={styles.page}>
      <DeclarationsClient schools={getSchoolColors()} returning={RETURNING} updated={DECISIONS.updated} deadline={DEADLINE} />
      <section>
        <h2>How this works</h2>
        <div className={styles.rules}>
          <p>
            <b>Players with college years left have to declare.</b> The NFL&apos;s deadline is {formatMonthDay(DEADLINE)},
            or {formatMonthDay(TITLE_GAME_DEADLINE)} for anyone in the national title
            game. <a href={NFL_CALENDAR} target="_blank" rel="noopener noreferrer">See the NFL calendar</a>
          </p>
          <p>
            <b>Players without any don&apos;t.</b> That usually means a fifth college season, or a spot in a senior
            all-star game. A few fifth-year players get another season, and some fourth-year seniors are out of years
            too, so &quot;no word yet&quot; doesn&apos;t always mean undecided.
          </p>
          <p>
            <b>Where it comes from.</b> Announcements are tracked by{" "}
            <a href={DECISIONS.source.url} target="_blank" rel="noopener noreferrer">{DECISIONS.source.name}</a>.
            Anyone going back to school comes off our board.
          </p>
        </div>
      </section>
    </div>
  );
}
