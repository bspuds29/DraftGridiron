"use client";

import { useState } from "react";
import Link from "next/link";
import type { Prospect, ScoutingReport } from "@/types";
import { getPercentilesByProspect } from "@/lib/percentiles";
import {
  formatBroadJump, alpha,
  formatHeight,
  formatForty,
  formatRAS,
  formatMeasurement,
  getPositionColor,
  getGradeColor,
} from "@/lib/utils";
import PositionBadge from "@/components/ui/PositionBadge";
import GradeBar from "@/components/ui/GradeBar";
import PercentileBar from "@/components/ui/PercentileBar";
import RadarChart from "@/components/charts/RadarChart";
import { CollegeLogo } from "@/components/ui/Logos";
import ProspectNotes from "@/components/prospect/ProspectNotes";
import StatsTab, { type PlayerStats } from "./StatsTab";
import PastDraftComparisons, { type HistoricalMatch } from "./PastDraftComparisons";

const PROFILE_TABS = ["Overview", "Stats", "Measurables", "Scouting", "Compare", "Past Draft Comparisons"] as const;
type ProfileTab = (typeof PROFILE_TABS)[number];

interface Props {
  prospect: Prospect;
  report: ScoutingReport | null;
  stats: PlayerStats | null;
  matches: HistoricalMatch[];
  headshot: string | null;
}

export default function ProspectProfile({ prospect, report, stats, matches, headshot }: Props) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("Overview");
  const [copied, setCopied] = useState(false);

  function shareProspect() {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: `${prospect.name} | Draft Gridiron`, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  }

  const percentiles = getPercentilesByProspect(prospect);
  const radarData = percentiles.map((p) => ({ label: p.metric_name, value: p.percentile_value }));

  const { color: posColor } = getPositionColor(prospect.position);

  const notesCard = (
    <div
      className="rounded-lg p-4 md:p-6"
      style={{ background: "rgba(255,215,0,0.04)", border: "1px solid rgba(255,215,0,0.18)" }}
    >
      <ProspectNotes prospectId={prospect.id} prospectName={prospect.name} />
    </div>
  );

  const measurables = [
    { label: "Height", value: formatHeight(prospect.height_in) },
    { label: "Weight", value: prospect.weight_lbs ? `${prospect.weight_lbs} lbs` : "—" },
    { label: "40-yd Dash", value: prospect.forty_time ? `${formatForty(prospect.forty_time)}s` : "—" },
    { label: "Vertical", value: prospect.vertical_in ? `${prospect.vertical_in}"` : "—" },
    { label: "Broad Jump", value: formatBroadJump(prospect.broad_jump_in) },
    { label: "3-Cone", value: prospect.three_cone ? `${prospect.three_cone}s` : "—" },
    { label: "Shuttle", value: prospect.shuttle ? `${prospect.shuttle}s` : "—" },
    { label: "Hand Size", value: formatMeasurement(prospect.hand_size_raw) },
    { label: "Arm Length", value: formatMeasurement(prospect.arm_length_raw) },
    { label: "Wingspan", value: formatMeasurement(prospect.wingspan_raw) },
    { label: "RAS Score", value: formatRAS(prospect.ras_score) },
  ];

  return (
    <div
      className="min-h-screen"
      style={{ fontFamily: "var(--font-barlow, sans-serif)" }}
    >
      {/* Back link + share (top bar) */}
      <div className="px-4 md:px-8 pt-4 flex items-center justify-between">
        <Link
          href="/"
          className="text-xs uppercase tracking-widest hover:opacity-80 transition-opacity flex items-center gap-1.5"
          style={{ color: "var(--text3)", letterSpacing: "0.1em" }}
        >
          ← Big Board
        </Link>
        {/* Share button — always visible */}
        <button
          onClick={shareProspect}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition hover:opacity-90 active:scale-95"
          style={{
            background: copied ? "rgba(0,200,130,0.12)" : "rgba(0,229,255,0.08)",
            border: `1px solid ${copied ? "rgba(0,200,130,0.35)" : "rgba(0,229,255,0.2)"}`,
            color: copied ? "var(--accent3)" : "var(--accent)",
            letterSpacing: "0.08em",
            fontFamily: "var(--font-barlow, sans-serif)",
          }}
        >
          {copied ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
              Share
            </>
          )}
        </button>
      </div>

      {/* Header */}
      <div
        className="px-4 md:px-8 py-5 md:py-6 border-b"
        style={{
          borderColor: "var(--border)",
        }}
      >
        {/* Top: headshot + name + badges (stacks on mobile) */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 max-w-6xl">
          <div className="flex items-center gap-4">
            {/* Headshot */}
            {headshot && (
              <div
                className="flex-shrink-0 rounded-xl overflow-hidden"
                style={{
                  width: 90,
                  height: 90,
                  background: "var(--bg2)",
                  border: `2px solid ${alpha(posColor, 19)}`,
                }}
              >
                <img
                  src={headshot}
                  alt={prospect.name}
                  width={90}
                  height={90}
                  style={{ objectFit: "cover", objectPosition: "top center", width: "100%", height: "100%" }}
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                />
              </div>
            )}

            <div>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <PositionBadge position={prospect.position} size="lg" />
                {prospect.round_projection && (
                  <span
                    className="text-xs px-2 py-1 rounded"
                    style={{
                      background: "rgba(127,255,0,0.1)",
                      border: "1px solid rgba(127,255,0,0.2)",
                      color: "var(--accent3)",
                      fontFamily: "var(--font-space-mono, monospace)",
                    }}
                  >
                    {prospect.round_projection} Projection
                  </span>
                )}
              </div>
              <h1
                className="text-2xl md:text-4xl font-black tracking-tight"
                style={{
                  fontFamily: "var(--font-orbitron, monospace)",
                  color: "var(--text)",
                  letterSpacing: "-0.02em",
                }}
              >
                {prospect.name}
              </h1>
              <div className="flex items-center gap-2 mt-1 text-sm md:text-base" style={{ color: "var(--text2)" }}>
                <CollegeLogo school={prospect.school} size={16} />
                <span className="truncate">{[prospect.school, prospect.conference, prospect.class_year].filter(Boolean).join(" · ")}</span>
              </div>
            </div>
          </div>

          {/* Grade badges — 2x2 grid on mobile, row on desktop */}
          <div className="grid grid-cols-2 md:flex gap-2 md:gap-4 flex-shrink-0">
            {[
              { label: "Overall Rank", value: `#${prospect.overall_rank}`, color: "var(--accent)" },
              { label: "Pos Rank", value: `#${prospect.positional_rank || "—"}`, color: "var(--gold)" },
              { label: "Composite", value: String(prospect.composite_grade), color: getGradeColor(prospect.composite_grade) },
              { label: "RAS", value: formatRAS(prospect.ras_score), color: "var(--accent3)" },
            ].map(({ label, value, color }) => (
              <div
                key={label}
                className="text-center p-2 md:p-3 rounded-lg"
                style={{
                  background: alpha(color, 4),
                  border: `1px solid ${alpha(color, 20)}`,
                  minWidth: 0,
                }}
              >
                <div
                  className="text-lg md:text-2xl font-bold"
                  style={{ color, fontFamily: "var(--font-orbitron, monospace)" }}
                >
                  {value}
                </div>
                <div
                  className="text-[11px] md:text-[11px] uppercase tracking-widest mt-1"
                  style={{ color: "var(--text3)" }}
                >
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Measurables bar */}
        <div
          className="flex gap-4 md:gap-6 mt-4 pt-4 border-t overflow-x-auto"
          style={{ borderColor: "var(--border)", scrollbarWidth: "none" }}
        >
          {measurables.slice(0, 6).map(({ label, value }) => (
            <div key={label} className="flex-shrink-0">
              <div
                className="text-[11px] uppercase tracking-widest mb-0.5"
                style={{ color: "var(--text3)" }}
              >
                {label}
              </div>
              <div
                className="text-sm font-semibold"
                style={{
                  color: "var(--text2)",
                  fontFamily: "var(--font-space-mono, monospace)",
                }}
              >
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Profile tabs */}
      <div
        className="flex gap-0 border-b overflow-x-auto"
        style={{ borderColor: "var(--border)", background: "var(--bg2)", scrollbarWidth: "none" }}
      >
        {PROFILE_TABS.map((tab) =>
          tab === "Compare" ? (
            <Link
              key={tab}
              href={`/compare?ids=${prospect.id}`}
              className="flex-shrink-0 px-3 md:px-4 py-3 text-[11px] md:text-xs uppercase tracking-wider font-medium transition duration-150 whitespace-nowrap"
              style={{
                color: "var(--text3)",
                borderBottom: "2px solid transparent",
                fontFamily: "var(--font-barlow, sans-serif)",
                letterSpacing: "0.08em",
              }}
            >
              {tab}
            </Link>
          ) : (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as ProfileTab)}
              className="flex-shrink-0 px-3 md:px-4 py-3 text-[11px] md:text-xs uppercase tracking-wider font-medium transition duration-150 whitespace-nowrap"
              style={{
                color: activeTab === tab ? "var(--accent)" : "var(--text3)",
                borderBottom: activeTab === tab ? "2px solid var(--accent)" : "2px solid transparent",
                fontFamily: "var(--font-barlow, sans-serif)",
                letterSpacing: "0.08em",
              }}
            >
              {tab}
            </button>
          )
        )}
      </div>

      {/* Tab content */}
      <div className="px-4 md:px-8 py-4 md:py-6 max-w-6xl">
        {activeTab === "Overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {/* Left: radar + percentiles */}
            <div className="space-y-4 md:space-y-6">
              <div
                className="rounded-lg p-4 md:p-6"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[11px] uppercase tracking-widest mb-4"
                  style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
                >
                  Athletic Profile
                </div>
                <div className="flex justify-center">
                  <RadarChart metrics={radarData} size={240} color={posColor} />
                </div>
              </div>

              <div
                className="rounded-lg p-4 md:p-6 space-y-4"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[11px] uppercase tracking-widest"
                  style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
                >
                  Percentile Rankings
                </div>
                {percentiles.map((p) => (
                  <PercentileBar key={p.metric_name} label={p.metric_name} value={p.percentile_value} />
                ))}
              </div>
            </div>

            {/* Right: grades + summary */}
            <div className="space-y-4 md:space-y-6">
              {/* Grade breakdown */}
              <div
                className="rounded-lg p-4 md:p-6"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[11px] uppercase tracking-widest mb-4"
                  style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
                >
                  Grade Breakdown
                </div>
                <div className="space-y-4">
                  {[
                    { label: "Composite Grade", value: prospect.composite_grade },
                    { label: "Floor Grade", value: prospect.floor_grade || 0 },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <div
                        className="text-xs mb-1.5"
                        style={{ color: "var(--text2)" }}
                      >
                        {label}
                      </div>
                      <GradeBar grade={value} height={6} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Player comp */}
              {prospect.player_comp && (
                <div
                  className="rounded-lg p-4 md:p-6"
                  style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
                >
                  <div
                    className="text-[11px] uppercase tracking-widest mb-2"
                    style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
                  >
                    Player Comparison
                  </div>
                  <div
                    className="text-xl font-bold"
                    style={{ color: "var(--gold)", fontFamily: "var(--font-barlow, sans-serif)" }}
                  >
                    {prospect.player_comp}
                  </div>
                  <div
                    className="text-xs mt-1"
                    style={{ color: "var(--text3)" }}
                  >
                    Historical comp based on athletic profile and production
                  </div>
                </div>
              )}

              {/* Summary */}
              {report?.summary && (
                <div
                  className="rounded-lg p-4 md:p-6"
                  style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
                >
                  <div
                    className="text-[11px] uppercase tracking-widest mb-3"
                    style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
                  >
                    Executive Summary
                  </div>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--text2)", lineHeight: "1.7" }}
                  >
                    {report?.summary}
                  </p>
                </div>
              )}

              {/* Risk factors */}
              {report?.risk_factors && (
                <div
                  className="rounded-lg p-4 md:p-6"
                  style={{
                    background: "rgba(255,61,87,0.05)",
                    border: "1px solid rgba(255,61,87,0.2)",
                  }}
                >
                  <div
                    className="text-[11px] uppercase tracking-widest mb-3"
                    style={{ color: "var(--accent2)", letterSpacing: "0.12em" }}
                  >
                    Risk Factors
                  </div>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "rgba(255,61,87,0.8)", lineHeight: "1.7" }}
                  >
                    {report?.risk_factors}
                  </p>
                </div>
              )}

              {/* My Notes */}
              {notesCard}
            </div>
          </div>
        )}

        {activeTab === "Measurables" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            <div
              className="rounded-lg p-4 md:p-6"
              style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
            >
              <div
                className="text-[11px] uppercase tracking-widest mb-4"
                style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
              >
                Combine Measurables
              </div>
              <div className="space-y-3">
                {measurables.map(({ label, value }) => (
                  <div
                    key={label}
                    className="flex justify-between items-center py-2 border-b"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <span className="text-sm" style={{ color: "var(--text2)" }}>
                      {label}
                    </span>
                    <span
                      className="text-sm font-bold"
                      style={{
                        color: "var(--text)",
                        fontFamily: "var(--font-space-mono, monospace)",
                      }}
                    >
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="rounded-lg p-4 md:p-6"
              style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
            >
              <div
                className="text-[11px] uppercase tracking-widest mb-4"
                style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
              >
                RAS Breakdown
              </div>
              <div className="flex flex-col items-center justify-center h-40">
                <div
                  className="text-6xl font-black"
                  style={{
                    color:
                      (prospect.ras_score || 0) >= 9
                        ? "var(--accent3)"
                        : (prospect.ras_score || 0) >= 7.5
                        ? "var(--accent)"
                        : "var(--text2)",
                    fontFamily: "var(--font-orbitron, monospace)",
                  }}
                >
                  {formatRAS(prospect.ras_score)}
                </div>
                <div
                  className="text-xs uppercase tracking-widest mt-2"
                  style={{ color: "var(--text3)" }}
                >
                  Relative Athletic Score
                </div>
                <div
                  className="text-xs mt-1"
                  style={{ color: "var(--text3)" }}
                >
                  Scale: 0.00 – 10.00
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "Scouting" && (
          <div className="space-y-4 md:space-y-6 max-w-3xl">
            {report?.offensive_summary && (
              <div
                className="rounded-lg p-4 md:p-6"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[11px] uppercase tracking-widest mb-3"
                  style={{ color: "var(--accent)", letterSpacing: "0.12em" }}
                >
                  Offensive Evaluation
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text2)", lineHeight: "1.7" }}>
                  {report?.offensive_summary}
                </p>
              </div>
            )}

            {report?.defensive_summary && (
              <div
                className="rounded-lg p-4 md:p-6"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[11px] uppercase tracking-widest mb-3"
                  style={{ color: "var(--accent2)", letterSpacing: "0.12em" }}
                >
                  Defensive Evaluation
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text2)", lineHeight: "1.7" }}>
                  {report?.defensive_summary}
                </p>
              </div>
            )}

            <div
              className="rounded-lg p-4 md:p-6"
              style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
            >
              <div
                className="text-[11px] uppercase tracking-widest mb-3"
                style={{ color: "var(--gold)", letterSpacing: "0.12em" }}
              >
                Executive Summary
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text2)", lineHeight: "1.7" }}>
                {report?.summary || "Full scouting evaluation pending."}
              </p>
            </div>

            {report?.risk_factors && (
              <div
                className="rounded-lg p-4 md:p-6"
                style={{
                  background: "rgba(255,61,87,0.05)",
                  border: "1px solid rgba(255,61,87,0.2)",
                }}
              >
                <div
                  className="text-[11px] uppercase tracking-widest mb-3"
                  style={{ color: "var(--accent2)", letterSpacing: "0.12em" }}
                >
                  Risk Factors
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(255,61,87,0.8)", lineHeight: "1.7" }}>
                  {report?.risk_factors}
                </p>
              </div>
            )}

            {/* My Notes */}
            {notesCard}
          </div>
        )}

        {activeTab === "Stats" && (
          <StatsTab
            stats={stats}
            position={prospect.position}
            name={prospect.name}
          />
        )}

        {activeTab === "Past Draft Comparisons" && (
          <PastDraftComparisons prospect={prospect} matches={matches} posColor={posColor} />
        )}
      </div>
    </div>
  );
}
