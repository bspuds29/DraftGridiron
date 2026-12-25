"use client";

import Link from "next/link";
import type { Prospect } from "@/types";
import FollowStar from "@/components/prospect/FollowStar";
import PositionBadge from "@/components/ui/PositionBadge";
import Headshot from "@/components/ui/Headshot";
import { CollegeLogo } from "@/components/ui/Logos";
import ProspectNotes from "@/components/prospect/ProspectNotes";
import PercentileCards from "@/components/prospect/PercentileCards";
import { useScoutingReport } from "@/hooks/useScoutingReport";
import { usePlayerPercentiles } from "@/hooks/usePlayerPercentiles";
import { formatHeight, formatForty, formatRAS, ROUND_NAMES } from "@/lib/utils";
import { entryLine } from "@/lib/draft-status";
import { COMBINE_NOTE } from "@/lib/prospects-data";
import { REPORTS_READY } from "@/lib/site";

interface RightPanelProps {
  prospect: Prospect | null;
}

export default function RightPanel({ prospect }: RightPanelProps) {
  const report = useScoutingReport(prospect?.id);
  const percentiles = usePlayerPercentiles(prospect);

  if (!prospect) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full"
        style={{ color: "var(--text3)" }}
      >
        <div
          className="text-4xl mb-3"
          style={{ color: "var(--border2)", fontFamily: "var(--font-orbitron, monospace)" }}
        >
          DG
        </div>
        <p className="text-base">
          Select a prospect
        </p>
      </div>
    );
  }

  const entry = entryLine(prospect);
  const measurables = [
    { label: "Height", value: prospect.height_in && formatHeight(prospect.height_in) },
    { label: "Weight", value: prospect.weight_lbs },
    { label: "40-yard", value: prospect.forty_time && formatForty(prospect.forty_time) },
    { label: "RAS", value: prospect.ras_score && formatRAS(prospect.ras_score) },
    { label: "Projected", value: prospect.round_projection && ROUND_NAMES[prospect.round_projection] },
  ].filter(({ value }) => value);

  return (
    <div className="flex flex-col h-full overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
      {/* Header */}
      <div
        className="p-4 border-b"
        style={{
          borderColor: "var(--border)",
          background: "var(--bg2)",
        }}
      >
        <div className="flex items-start gap-3 mb-2">
          <Headshot prospect={prospect} size={48} />
          <div className="flex-1 min-w-0">
            <h2
              className="text-2xl font-bold leading-none"
              style={{
                color: "var(--text)",
              }}
            >
              {prospect.name}
            </h2>
            <div className="flex items-center gap-1.5 text-base leading-tight mt-1.5" style={{ color: "var(--text2)" }}>
              <CollegeLogo school={prospect.school} size={18} />
              {[prospect.school, prospect.conference].filter(Boolean).join(", ")}
            </div>
          </div>
          <PositionBadge position={prospect.position} size="md" />
          <FollowStar player={prospect} className="-mr-2 -mt-2" />
        </div>

        {/* Quick measurables */}
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-2 mt-4">
          {measurables.map(({ label, value }) => (
            <div key={label}>
              <div className="text-base leading-tight" style={{ color: "var(--text2)" }}>{label}</div>
              <div className="text-lg leading-tight font-bold">{value}</div>
            </div>
          ))}
        </div>
        {entry && (
          <p className="mt-3 text-base leading-tight font-semibold">
            <Link href="/declarations" className="hover:underline underline-offset-4">{entry}</Link>
          </p>
        )}
        {COMBINE_NOTE && <p className="mt-1.5 text-base leading-tight" style={{ color: "var(--text2)" }}>{COMBINE_NOTE}</p>}
      </div>

      {/* Rank cards */}
      <div className="grid grid-cols-3 gap-2 p-3 border-b" style={{ borderColor: "var(--border)" }}>
        <div
          className="text-center p-2 rounded"
          style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)" }}
        >
          <div className="text-base leading-tight mb-1.5" style={{ color: "var(--text2)" }}>
            Overall
          </div>
          <div
            className="text-2xl font-bold"
            style={{ color: "var(--accent)", fontFamily: "var(--font-orbitron, monospace)" }}
          >
            #{prospect.overall_rank}
          </div>
        </div>
        <div
          className="text-center p-2 rounded"
          style={{ background: "rgba(255,215,0,0.05)", border: "1px solid rgba(255,215,0,0.15)" }}
        >
          <div className="text-base leading-tight mb-1.5" style={{ color: "var(--text2)" }}>
            At position
          </div>
          <div
            className="text-2xl font-bold"
            style={{ color: "var(--gold)", fontFamily: "var(--font-orbitron, monospace)" }}
          >
            #{prospect.positional_rank || "—"}
          </div>
        </div>
        <div
          className="text-center p-2 rounded"
          style={{ background: "rgba(127,255,0,0.05)", border: "1px solid rgba(127,255,0,0.15)" }}
        >
          <div className="text-base leading-tight mb-1.5" style={{ color: "var(--text2)" }}>
            Grade
          </div>
          <div
            className="text-2xl font-bold"
            style={{ color: "var(--accent3)", fontFamily: "var(--font-orbitron, monospace)" }}
          >
            {prospect.composite_grade}
          </div>
        </div>
      </div>

      <PercentileCards
        percentiles={percentiles}
        boxClassName="p-4 border-b"
        boxStyle={{ borderColor: "var(--border)" }}
        chartSize={220}
      />

      {/* Player comp */}
      {prospect.player_comp && <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
        <div
          className="text-base mb-1"
          style={{ color: "var(--text3)" }}
        >
          Plays like
        </div>
        <div
          className="text-base font-semibold"
          style={{
            color: "var(--gold)",
          }}
        >
          {prospect.player_comp}
        </div>
      </div>}

      {/* Summary */}
      {(report?.summary || !REPORTS_READY) && (
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
          <div
            className="text-xl font-bold leading-tight mb-1.5"
          >
            Scouting report
          </div>
          <p
            className="text-[17px]"
            style={{ color: "var(--text2)", lineHeight: "1.5" }}
          >
            {report?.summary ?? "Coming soon!"}
          </p>
        </div>
      )}

      {/* Risk factors */}
      {report?.risk_factors && (
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
          <div
            className="text-xl font-bold leading-tight mb-1.5"
            style={{ color: "var(--accent2)" }}
          >
            Risks
          </div>
          <p
            className="text-[17px]"
            style={{ color: "var(--text2)", lineHeight: "1.5" }}
          >
            {report.risk_factors}
          </p>
        </div>
      )}

      <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
        <ProspectNotes key={prospect.id} prospectId={prospect.id} prospectName={prospect.name} />
      </div>

      {/* Full profile link */}
      <div className="p-4">
        <Link
          href={`/players/${prospect.slug}`}
          className="block w-full text-center py-2.5 rounded text-lg leading-tight font-bold transition duration-200 hover:opacity-90"
          style={{
            background: "rgba(0,229,255,0.1)",
            border: "1px solid rgba(0,229,255,0.3)",
            color: "var(--accent)",
          }}
        >
          {REPORTS_READY ? "Full scouting report" : "Full profile"} →
        </Link>
      </div>
    </div>
  );
}
