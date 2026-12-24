"use client";

import Link from "next/link";
import { Prospect } from "@/types";
import PositionBadge from "@/components/ui/PositionBadge";
import PercentileBar from "@/components/ui/PercentileBar";
import RadarChart from "@/components/charts/RadarChart";
import { CollegeLogo } from "@/components/ui/Logos";
import ProspectNotes from "@/components/prospect/ProspectNotes";
import { useScoutingReport } from "@/hooks/useScoutingReport";
import { formatHeight, formatForty, formatRAS } from "@/lib/utils";
import { getPercentilesByProspect } from "@/lib/percentiles";

interface RightPanelProps {
  prospect: Prospect | null;
}

export default function RightPanel({ prospect }: RightPanelProps) {
  const report = useScoutingReport(prospect?.id);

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
        <p className="text-sm tracking-wider uppercase" style={{ letterSpacing: "0.1em" }}>
          Select a prospect
        </p>
      </div>
    );
  }

  const percentiles = getPercentilesByProspect(prospect);
  const radarData = percentiles.map((p) => ({ label: p.metric_name, value: p.percentile_value }));

  const measurables = [
    { label: "HT", value: formatHeight(prospect.height_in) },
    { label: "WT", value: prospect.weight_lbs ? `${prospect.weight_lbs}` : "—" },
    { label: "40", value: formatForty(prospect.forty_time) },
    { label: "RAS", value: formatRAS(prospect.ras_score) },
    { label: "PROJ", value: prospect.round_projection || "—" },
  ];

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
        <div className="flex items-start justify-between mb-2">
          <div>
            <h2
              className="text-lg font-bold leading-tight"
              style={{
                color: "var(--text)",
                fontFamily: "var(--font-barlow, sans-serif)",
                letterSpacing: "0.02em",
              }}
            >
              {prospect.name}
            </h2>
            <div className="flex items-center gap-1 text-xs mt-0.5" style={{ color: "var(--text3)" }}>
              <CollegeLogo school={prospect.school} size={14} />
              {[prospect.school, prospect.conference].filter(Boolean).join(" · ")}
            </div>
          </div>
          <PositionBadge position={prospect.position} size="md" />
        </div>

        {/* Quick measurables */}
        <div className="grid grid-cols-5 gap-1 mt-3">
          {measurables.map(({ label, value }) => (
            <div key={label} className="text-center">
              <div
                className="text-[11px] uppercase tracking-wider mb-0.5"
                style={{ color: "var(--text3)" }}
              >
                {label}
              </div>
              <div
                className="text-xs font-bold"
                style={{
                  color: "var(--text2)",
                  fontFamily: "var(--font-space-mono, monospace)",
                  fontSize: "11px",
                }}
              >
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rank cards */}
      <div className="grid grid-cols-3 gap-2 p-3 border-b" style={{ borderColor: "var(--border)" }}>
        <div
          className="text-center p-2 rounded"
          style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)" }}
        >
          <div className="text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--text3)" }}>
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
          <div className="text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--text3)" }}>
            Pos Rank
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
          <div className="text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--text3)" }}>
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

      {/* Radar chart */}
      <div className="flex justify-center p-4 border-b" style={{ borderColor: "var(--border)" }}>
        <RadarChart metrics={radarData} size={220} />
      </div>

      {/* Percentile bars */}
      <div className="p-4 border-b space-y-3" style={{ borderColor: "var(--border)" }}>
        <div
          className="text-xs uppercase tracking-widest mb-2"
          style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
        >
          Percentile Rankings
        </div>
        {percentiles.map((p) => (
          <PercentileBar key={p.metric_name} label={p.metric_name} value={p.percentile_value} />
        ))}
      </div>

      {/* Player comp */}
      <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
        <div
          className="text-xs uppercase tracking-widest mb-1"
          style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
        >
          Player Comp
        </div>
        <div
          className="text-sm font-semibold"
          style={{
            color: prospect.player_comp ? "var(--gold)" : "var(--text3)",
            fontFamily: "var(--font-barlow, sans-serif)",
            fontStyle: prospect.player_comp ? "normal" : "italic",
          }}
        >
          {prospect.player_comp || "No comp yet"}
        </div>
      </div>

      {/* Summary */}
      {report?.summary && (
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
          <div
            className="text-xs uppercase tracking-widest mb-2"
            style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
          >
            Scouting Summary
          </div>
          <p
            className="text-xs leading-relaxed"
            style={{ color: "var(--text2)", lineHeight: "1.6" }}
          >
            {report.summary}
          </p>
        </div>
      )}

      {/* Risk factors */}
      {report?.risk_factors && (
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
          <div
            className="text-xs uppercase tracking-widest mb-2"
            style={{ color: "var(--accent2)", letterSpacing: "0.12em" }}
          >
            Risk Factors
          </div>
          <p
            className="text-xs leading-relaxed"
            style={{ color: "rgba(255,61,87,0.8)", lineHeight: "1.6" }}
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
          className="block w-full text-center py-2 rounded text-xs font-semibold tracking-widest uppercase transition duration-200 hover:opacity-90"
          style={{
            background: "rgba(0,229,255,0.1)",
            border: "1px solid rgba(0,229,255,0.3)",
            color: "var(--accent)",
            fontFamily: "var(--font-orbitron, monospace)",
            letterSpacing: "0.1em",
          }}
        >
          Full Scouting Report →
        </Link>
      </div>
    </div>
  );
}
