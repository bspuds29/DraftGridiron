"use client";

import { useState, useEffect, useRef } from "react";
import { Prospect } from "@/types";
import PositionBadge from "@/components/ui/PositionBadge";
import PercentileBar from "@/components/ui/PercentileBar";
import RadarChart from "@/components/charts/RadarChart";
import { formatHeight, formatForty, formatRAS, getPositionMetrics } from "@/lib/utils";
import { getPercentilesByProspect } from "@/lib/prospects-data";
import Link from "next/link";
import { getCollegeLogo } from "@/lib/college-logos";

const MAX_NOTE_CHARS = 500;

function noteKey(id: string) {
  return `dg_note_${id}`;
}

function savedNote(id: string): { text: string; updatedAt: string } | null {
  try {
    const raw = localStorage.getItem(noteKey(id));
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveNote(id: string, text: string) {
  try {
    localStorage.setItem(noteKey(id), JSON.stringify({ text, updatedAt: new Date().toISOString() }));
  } catch { /* ignore */ }
}

function deleteNote(id: string) {
  try { localStorage.removeItem(noteKey(id)); } catch { /* ignore */ }
}

function formatTs(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
      " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  } catch { return ""; }
}

interface RightPanelProps {
  prospect: Prospect | null;
}

export default function RightPanel({ prospect }: RightPanelProps) {
  const [noteText, setNoteText] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load note whenever the prospect changes
  useEffect(() => {
    if (!prospect) return;
    const stored = savedNote(prospect.id);
    setNoteText(stored?.text ?? "");
    setSavedAt(stored?.updatedAt ?? null);
    setEditing(false);
    setDraft("");
  }, [prospect?.id]);

  // Auto-focus textarea when entering edit mode
  useEffect(() => {
    if (editing) {
      setTimeout(() => textareaRef.current?.focus(), 30);
    }
  }, [editing]);

  function startEditing() {
    setDraft(noteText);
    setEditing(true);
  }

  function commitNote() {
    if (!prospect) return;
    const trimmed = draft.trim();
    if (trimmed === noteText) { setEditing(false); return; }
    if (trimmed === "") {
      deleteNote(prospect.id);
      setNoteText("");
      setSavedAt(null);
    } else {
      saveNote(prospect.id, trimmed);
      setNoteText(trimmed);
      setSavedAt(new Date().toISOString());
    }
    setEditing(false);
  }

  function cancelEdit() {
    setDraft("");
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Escape") { cancelEdit(); return; }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { commitNote(); }
  }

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
  const metrics = getPositionMetrics(prospect.position);
  const radarData = metrics.map((label, i) => ({
    label,
    value: percentiles[i]?.percentile_value || 50,
  }));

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
              {getCollegeLogo(prospect.school) && (
                <img src={getCollegeLogo(prospect.school)!} alt={prospect.school} width={14} height={14} className="college-logo" style={{ objectFit: "contain", flexShrink: 0 }} />
              )}
              {prospect.school} · {prospect.conference}
            </div>
          </div>
          <PositionBadge position={prospect.position} size="md" />
        </div>

        {/* Quick measurables */}
        <div className="grid grid-cols-5 gap-1 mt-3">
          {measurables.map(({ label, value }) => (
            <div key={label} className="text-center">
              <div
                className="text-[9px] uppercase tracking-wider mb-0.5"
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
          <div className="text-[9px] uppercase tracking-wider mb-1" style={{ color: "var(--text3)" }}>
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
          <div className="text-[9px] uppercase tracking-wider mb-1" style={{ color: "var(--text3)" }}>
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
          <div className="text-[9px] uppercase tracking-wider mb-1" style={{ color: "var(--text3)" }}>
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
          {prospect.player_comp || "No player comp yet!"}
        </div>
      </div>

      {/* Summary */}
      {prospect.summary && (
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
            {prospect.summary}
          </p>
        </div>
      )}

      {/* Risk factors */}
      {prospect.risk_factors && (
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
          <div
            className="text-xs uppercase tracking-widest mb-2"
            style={{ color: "var(--accent2)", letterSpacing: "0.12em" }}
          >
            ⚠ Risk Factors
          </div>
          <p
            className="text-xs leading-relaxed"
            style={{ color: "rgba(255,61,87,0.8)", lineHeight: "1.6" }}
          >
            {prospect.risk_factors}
          </p>
        </div>
      )}

      {/* ── MY NOTES ───────────────────────────────────────── */}
      <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--gold)" }}>
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            <span
              className="text-[10px] uppercase tracking-widest"
              style={{ color: "var(--gold)", letterSpacing: "0.12em" }}
            >
              My Notes
            </span>
          </div>
          {!editing && (
            <button
              onClick={startEditing}
              className="text-[9px] uppercase tracking-wider px-2 py-0.5 rounded transition-all"
              style={{
                background: "rgba(255,215,0,0.07)",
                border: "1px solid rgba(255,215,0,0.2)",
                color: "var(--gold)",
                letterSpacing: "0.08em",
              }}
            >
              {noteText ? "Edit" : "+ Add"}
            </button>
          )}
        </div>

        {editing ? (
          <div>
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, MAX_NOTE_CHARS))}
              onKeyDown={handleKeyDown}
              onBlur={commitNote}
              placeholder={`Notes on ${prospect.name}…`}
              rows={4}
              className="w-full rounded px-3 py-2 text-xs leading-relaxed outline-none resize-none"
              style={{
                background: "rgba(255,215,0,0.04)",
                border: "1px solid rgba(255,215,0,0.3)",
                color: "var(--text)",
                fontFamily: "var(--font-barlow, sans-serif)",
                fontSize: "12px",
                lineHeight: "1.6",
              }}
            />
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-[9px]" style={{ color: "var(--text3)" }}>
                {draft.length}/{MAX_NOTE_CHARS} · ⌘↵ save · Esc cancel
              </span>
              <div className="flex gap-1.5">
                <button
                  onMouseDown={(e) => { e.preventDefault(); cancelEdit(); }}
                  className="text-[9px] px-2 py-0.5 rounded transition-all"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border)", color: "var(--text3)" }}
                >
                  Cancel
                </button>
                <button
                  onMouseDown={(e) => { e.preventDefault(); commitNote(); }}
                  className="text-[9px] px-2 py-0.5 rounded transition-all"
                  style={{ background: "rgba(255,215,0,0.12)", border: "1px solid rgba(255,215,0,0.3)", color: "var(--gold)" }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        ) : noteText ? (
          <div
            onClick={startEditing}
            className="cursor-pointer rounded px-3 py-2 transition-all hover:brightness-110"
            style={{ background: "rgba(255,215,0,0.04)", border: "1px solid rgba(255,215,0,0.12)" }}
          >
            <p
              className="text-xs leading-relaxed whitespace-pre-wrap"
              style={{ color: "var(--text2)", lineHeight: "1.6" }}
            >
              {noteText}
            </p>
            {savedAt && (
              <div className="text-[9px] mt-1.5" style={{ color: "var(--text3)" }}>
                Saved {formatTs(savedAt)}
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={startEditing}
            className="w-full text-left rounded px-3 py-2.5 transition-all"
            style={{ background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(255,215,0,0.15)", color: "var(--text3)" }}
          >
            <span className="text-[11px] italic">Click to add a note on {prospect.name}…</span>
          </button>
        )}
      </div>

      {/* Full profile link */}
      <div className="p-4">
        <Link
          href={`/players/${prospect.slug || prospect.name.toLowerCase().replace(/\s+/g, "-")}`}
          className="block w-full text-center py-2 rounded text-xs font-semibold tracking-widest uppercase transition-all duration-200 hover:opacity-90"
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
