"use client";

import { useState, useEffect, useRef } from "react";
import { Prospect } from "@/types";
import { getPercentilesByProspect } from "@/lib/prospects-data";
import {
  formatHeight,
  formatForty,
  formatRAS,
  formatMeasurement,
  getPositionMetrics,
  getPositionColor,
  getGradeColor,
} from "@/lib/utils";
import PositionBadge from "@/components/ui/PositionBadge";
import GradeBar from "@/components/ui/GradeBar";
import PercentileBar from "@/components/ui/PercentileBar";
import RadarChart from "@/components/charts/RadarChart";
import Link from "next/link";
import { getCollegeLogo } from "@/lib/college-logos";
import StatsTab from "./StatsTab";
import PastDraftComparisons from "./PastDraftComparisons";
import headshotMap from "@/lib/cfbd-headshots.json";

const PROFILE_TABS = ["Overview", "Stats", "Measurables", "Scouting", "Compare", "Past Draft Comparisons"] as const;
type ProfileTab = (typeof PROFILE_TABS)[number];

interface Props {
  prospect: Prospect;
}

const MAX_NOTE = 500;

function getNoteData(id: string): { text: string; updatedAt: string } | null {
  try { const r = localStorage.getItem(`dg_note_${id}`); return r ? JSON.parse(r) : null; }
  catch { return null; }
}
function persistNote(id: string, text: string) {
  try { localStorage.setItem(`dg_note_${id}`, JSON.stringify({ text, updatedAt: new Date().toISOString() })); }
  catch { /* ignore */ }
}
function removeNote(id: string) {
  try { localStorage.removeItem(`dg_note_${id}`); } catch { /* ignore */ }
}
function fmtTs(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
      " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  } catch { return ""; }
}

export default function ProspectProfile({ prospect }: Props) {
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

  // ── NOTES STATE ─────────────────────────────────────────────────
  const [noteText, setNoteText] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const stored = getNoteData(prospect.id);
    setNoteText(stored?.text ?? "");
    setSavedAt(stored?.updatedAt ?? null);
    setEditing(false);
    setDraft("");
  }, [prospect.id]);

  useEffect(() => { if (editing) setTimeout(() => taRef.current?.focus(), 30); }, [editing]);

  function startEdit() { setDraft(noteText); setEditing(true); }
  function cancelEdit() { setDraft(""); setEditing(false); }
  function commitNote() {
    const t = draft.trim();
    if (t === noteText) { setEditing(false); return; }
    if (t === "") { removeNote(prospect.id); setNoteText(""); setSavedAt(null); }
    else { persistNote(prospect.id, t); setNoteText(t); setSavedAt(new Date().toISOString()); }
    setEditing(false);
  }
  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Escape") { cancelEdit(); return; }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) commitNote();
  }

  const percentiles = getPercentilesByProspect(prospect);
  const metrics = getPositionMetrics(prospect.position);
  const radarData = metrics.map((label, i) => ({
    label,
    value: percentiles[i]?.percentile_value || 50,
  }));

  const { color: posColor } = getPositionColor(prospect.position);

  // ── NOTES CARD (shared across tabs) ─────────────────────────────
  const notesCard = (
    <div
      className="rounded-lg p-6"
      style={{ background: "rgba(255,215,0,0.04)", border: "1px solid rgba(255,215,0,0.18)" }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--gold)" }}>
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
          <span className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: "var(--gold)", letterSpacing: "0.12em" }}>
            My Notes
          </span>
        </div>
        {!editing && (
          <button
            onClick={startEdit}
            className="text-xs px-3 py-1 rounded transition-all font-medium"
            style={{
              background: "rgba(255,215,0,0.1)",
              border: "1px solid rgba(255,215,0,0.25)",
              color: "var(--gold)",
            }}
          >
            {noteText ? "Edit" : "+ Add Note"}
          </button>
        )}
      </div>

      {editing ? (
        <div>
          <textarea
            ref={taRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX_NOTE))}
            onKeyDown={onKeyDown}
            onBlur={commitNote}
            placeholder={`Your personal scouting notes on ${prospect.name}…`}
            rows={5}
            className="w-full rounded-lg px-4 py-3 text-sm leading-relaxed outline-none resize-none"
            style={{
              background: "rgba(255,215,0,0.05)",
              border: "1px solid rgba(255,215,0,0.35)",
              color: "var(--text)",
              fontFamily: "var(--font-barlow, sans-serif)",
              fontSize: "13px",
              lineHeight: "1.65",
            }}
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px]" style={{ color: "var(--text3)" }}>
              {draft.length}/{MAX_NOTE} chars · ⌘↵ to save · Esc to cancel
            </span>
            <div className="flex gap-2">
              <button
                onMouseDown={(e) => { e.preventDefault(); cancelEdit(); }}
                className="text-xs px-3 py-1 rounded transition-all"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid var(--border)", color: "var(--text3)" }}
              >
                Cancel
              </button>
              <button
                onMouseDown={(e) => { e.preventDefault(); commitNote(); }}
                className="text-xs px-3 py-1 rounded transition-all font-semibold"
                style={{ background: "rgba(255,215,0,0.14)", border: "1px solid rgba(255,215,0,0.35)", color: "var(--gold)" }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      ) : noteText ? (
        <div
          onClick={startEdit}
          className="cursor-pointer rounded-lg px-4 py-3 transition-all hover:brightness-110"
          style={{ background: "rgba(255,215,0,0.04)", border: "1px solid rgba(255,215,0,0.1)" }}
        >
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "var(--text2)", lineHeight: "1.65" }}>
            {noteText}
          </p>
          {savedAt && (
            <div className="text-[10px] mt-2" style={{ color: "var(--text3)" }}>
              Last saved {fmtTs(savedAt)}
            </div>
          )}
        </div>
      ) : (
        <button
          onClick={startEdit}
          className="w-full text-left rounded-lg px-4 py-4 transition-all"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(255,215,0,0.2)", color: "var(--text3)" }}
        >
          <span className="text-sm italic">Click to add your personal scouting notes on {prospect.name}…</span>
        </button>
      )}
    </div>
  );

  const measurables = [
    { label: "Height", value: formatHeight(prospect.height_in) },
    { label: "Weight", value: prospect.weight_lbs ? `${prospect.weight_lbs} lbs` : "—" },
    { label: "40-yd Dash", value: prospect.forty_time ? `${formatForty(prospect.forty_time)}s` : "—" },
    { label: "Vertical", value: prospect.vertical_in ? `${prospect.vertical_in}"` : "—" },
    { label: "Broad Jump", value: prospect.broad_jump_in ? `${prospect.broad_jump_in}"` : "—" },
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
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all hover:opacity-90 active:scale-95"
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
          background: `linear-gradient(135deg, ${posColor}08 0%, transparent 60%)`,
        }}
      >
        {/* Top: headshot + name + badges (stacks on mobile) */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 max-w-6xl">
          <div className="flex items-center gap-4">
            {/* Headshot */}
            {(headshotMap as Record<string, string>)[prospect.id] && (
              <div
                className="flex-shrink-0 rounded-xl overflow-hidden"
                style={{
                  width: 90,
                  height: 90,
                  background: `linear-gradient(135deg, ${posColor}18 0%, var(--bg2) 100%)`,
                  border: `2px solid ${posColor}30`,
                  boxShadow: `0 0 24px ${posColor}20`,
                }}
              >
                <img
                  src={(headshotMap as Record<string, string>)[prospect.id]}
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
                {getCollegeLogo(prospect.school) && (
                  <img src={getCollegeLogo(prospect.school)!} alt={prospect.school} width={16} height={16} className="college-logo" style={{ objectFit: "contain", flexShrink: 0 }} />
                )}
                <span className="truncate">{prospect.school} · {prospect.conference} · {prospect.class_year}</span>
              </div>
            </div>
          </div>

          {/* Grade badges — 2x2 grid on mobile, row on desktop */}
          <div className="grid grid-cols-4 md:flex gap-2 md:gap-4 flex-shrink-0">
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
                  background: `${color}08`,
                  border: `1px solid ${color}25`,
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
                  className="text-[8px] md:text-[9px] uppercase tracking-widest mt-1"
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
                className="text-[9px] uppercase tracking-widest mb-0.5"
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
        className="flex gap-1 px-8 border-b"
        style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
      >
        {PROFILE_TABS.map((tab) =>
          tab === "Compare" ? (
            <Link
              key={tab}
              href={`/compare?ids=${prospect.id}`}
              className="px-4 py-3 text-xs uppercase tracking-wider font-medium transition-all duration-150"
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
              className="px-4 py-3 text-xs uppercase tracking-wider font-medium transition-all duration-150"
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
      <div className="px-8 py-6 max-w-6xl">
        {activeTab === "Overview" && (
          <div className="grid grid-cols-2 gap-8">
            {/* Left: radar + percentiles */}
            <div className="space-y-6">
              <div
                className="rounded-lg p-6"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[10px] uppercase tracking-widest mb-4"
                  style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
                >
                  Athletic Profile
                </div>
                <div className="flex justify-center">
                  <RadarChart metrics={radarData} size={280} color={posColor} />
                </div>
              </div>

              <div
                className="rounded-lg p-6 space-y-4"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[10px] uppercase tracking-widest"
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
            <div className="space-y-6">
              {/* Grade breakdown */}
              <div
                className="rounded-lg p-6"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[10px] uppercase tracking-widest mb-4"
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
                  className="rounded-lg p-6"
                  style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
                >
                  <div
                    className="text-[10px] uppercase tracking-widest mb-2"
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
              {prospect.summary && (
                <div
                  className="rounded-lg p-6"
                  style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
                >
                  <div
                    className="text-[10px] uppercase tracking-widest mb-3"
                    style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
                  >
                    Executive Summary
                  </div>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--text2)", lineHeight: "1.7" }}
                  >
                    {prospect.summary}
                  </p>
                </div>
              )}

              {/* Risk factors */}
              {prospect.risk_factors && (
                <div
                  className="rounded-lg p-6"
                  style={{
                    background: "rgba(255,61,87,0.05)",
                    border: "1px solid rgba(255,61,87,0.2)",
                  }}
                >
                  <div
                    className="text-[10px] uppercase tracking-widest mb-3"
                    style={{ color: "var(--accent2)", letterSpacing: "0.12em" }}
                  >
                    ⚠ Risk Factors
                  </div>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "rgba(255,61,87,0.8)", lineHeight: "1.7" }}
                  >
                    {prospect.risk_factors}
                  </p>
                </div>
              )}

              {/* My Notes */}
              {notesCard}
            </div>
          </div>
        )}

        {activeTab === "Measurables" && (
          <div className="grid grid-cols-2 gap-8">
            <div
              className="rounded-lg p-6"
              style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
            >
              <div
                className="text-[10px] uppercase tracking-widest mb-4"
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
              className="rounded-lg p-6"
              style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
            >
              <div
                className="text-[10px] uppercase tracking-widest mb-4"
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
                    textShadow: "0 0 30px currentColor",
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
          <div className="space-y-6 max-w-3xl">
            {prospect.offensive_summary && (
              <div
                className="rounded-lg p-6"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[10px] uppercase tracking-widest mb-3"
                  style={{ color: "var(--accent)", letterSpacing: "0.12em" }}
                >
                  Offensive Evaluation
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text2)", lineHeight: "1.7" }}>
                  {prospect.offensive_summary}
                </p>
              </div>
            )}

            {prospect.defensive_summary && (
              <div
                className="rounded-lg p-6"
                style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
              >
                <div
                  className="text-[10px] uppercase tracking-widest mb-3"
                  style={{ color: "var(--accent2)", letterSpacing: "0.12em" }}
                >
                  Defensive Evaluation
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text2)", lineHeight: "1.7" }}>
                  {prospect.defensive_summary}
                </p>
              </div>
            )}

            <div
              className="rounded-lg p-6"
              style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
            >
              <div
                className="text-[10px] uppercase tracking-widest mb-3"
                style={{ color: "var(--gold)", letterSpacing: "0.12em" }}
              >
                Executive Summary
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text2)", lineHeight: "1.7" }}>
                {prospect.summary || "Full scouting evaluation pending."}
              </p>
            </div>

            {prospect.risk_factors && (
              <div
                className="rounded-lg p-6"
                style={{
                  background: "rgba(255,61,87,0.05)",
                  border: "1px solid rgba(255,61,87,0.2)",
                }}
              >
                <div
                  className="text-[10px] uppercase tracking-widest mb-3"
                  style={{ color: "var(--accent2)", letterSpacing: "0.12em" }}
                >
                  ⚠ Risk Factors
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(255,61,87,0.8)", lineHeight: "1.7" }}>
                  {prospect.risk_factors}
                </p>
              </div>
            )}

            {/* My Notes */}
            {notesCard}
          </div>
        )}

        {activeTab === "Stats" && (
          <StatsTab
            prospectId={prospect.id}
            position={prospect.position}
            name={prospect.name}
          />
        )}

        {activeTab === "Past Draft Comparisons" && (
          <PastDraftComparisons prospect={prospect} posColor={posColor} />
        )}
      </div>
    </div>
  );
}
