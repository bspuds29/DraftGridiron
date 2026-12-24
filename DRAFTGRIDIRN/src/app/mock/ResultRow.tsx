import Link from "next/link";
import Headshot from "@/components/ui/Headshot";
import { TeamLogo } from "@/components/ui/Logos";
import { gradeColor } from "@/lib/draft-grades";
import type { SharedPlayer } from "@/lib/shared-draft";
import { ink } from "@/lib/utils";

interface Props {
  pick: { pick: number; teamAbbr: string; prospect: SharedPlayer };
  showTeam?: boolean;
  /** One of the person's own picks, in a list of everyone's. */
  mine?: boolean;
  grade?: string;
  /** Adds the player's place on the board. */
  detailed?: boolean;
  /** Follows the place on the board, such as "great value". */
  note?: string;
  /** Makes the name open the player's page. */
  linked?: boolean;
}

/** One pick of a finished draft. */
export default function ResultRow({ pick, showTeam, mine, grade, detailed, note, linked }: Props) {
  const p = pick.prospect;
  const onBoard = p.overall_rank > 0;
  return (
    <div className="flex items-center gap-3 border-b py-2.5" style={{ borderColor: "var(--border)" }}>
      <span className="w-9 flex-shrink-0 text-center text-xl font-bold" style={{ color: "var(--text2)" }}>{pick.pick}</span>
      {showTeam && <TeamLogo abbr={pick.teamAbbr} size={36} />}
      <Headshot prospect={p} size={48} />
      <div className="min-w-0 flex-1 leading-tight">
        <div className="text-xl font-bold" style={{ color: mine ? "var(--accent)" : "var(--text)" }}>
          {linked && onBoard ? <Link href={`/players/${p.slug}`} prefetch={false} className="hover:underline underline-offset-4">{p.name}</Link> : p.name}
        </div>
        <div className="text-base" style={{ color: "var(--text2)" }}>
          <b style={{ color: "var(--text)" }}>{p.position}</b> {p.school}
        </div>
        {(detailed || !onBoard) && (
          <div className="text-base" style={{ color: "var(--text2)" }}>
            {onBoard ? `#${p.overall_rank} on our board` : "No longer on our board"}{note && `, ${note}`}
          </div>
        )}
      </div>
      {grade && (
        <span className="w-12 flex-shrink-0 text-center text-xl font-black" style={{ color: ink(gradeColor(grade)), fontFamily: "var(--font-orbitron, monospace)" }}>
          {grade}
        </span>
      )}
    </div>
  );
}
