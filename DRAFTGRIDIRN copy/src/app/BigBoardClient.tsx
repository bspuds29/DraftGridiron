"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { Prospect, SortField, Position, POSITIONS } from "@/types";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { daysUntilDraft, getPositionColor, getGradeColor, formatHeight, formatForty, formatRAS } from "@/lib/utils";
import ProspectTable from "@/components/prospect/ProspectTable";
import RightPanel from "@/components/prospect/RightPanel";
import PositionBadge from "@/components/ui/PositionBadge";
import GradeBar from "@/components/ui/GradeBar";

const TABS = ["Big Board"] as const;
type Tab = (typeof TABS)[number];
type SideGroup = "ALL" | "OFFENSE" | "DEFENSE" | "SPECIAL";
type BoardScope = "ALL" | "TOP100" | "TOP50" | "TOP30";

const OFFENSE_POSITIONS: Position[] = ["QB", "RB", "WR", "TE", "OT", "IOL"];
const DEFENSE_POSITIONS: Position[] = ["EDGE", "DL", "LB", "CB", "S"];
const SPECIAL_POSITIONS: Position[] = ["K", "P"];

const TIER_LABELS: { label: string; min: number; max: number; color: string }[] = [
  { label: "ELITE", min: 90, max: 100, color: "var(--accent3)" },
  { label: "FIRST ROUND", min: 78, max: 89, color: "var(--accent)" },
  { label: "DAY 2", min: 68, max: 77, color: "var(--gold)" },
  { label: "DAY 3", min: 0, max: 67, color: "var(--text3)" },
];

/** Parse one CSV row respecting double-quoted fields */
function parseCSVRow(row: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < row.length; i++) {
    const c = row[i];
    if (c === '"') {
      if (inQ && row[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (c === "," && !inQ) { result.push(cur); cur = ""; }
    else cur += c;
  }
  result.push(cur);
  return result;
}

function defaultSort(list: Prospect[], field: SortField, dir: "asc" | "desc") {
  return [...list].sort((a, b) => {
    const d = dir === "asc" ? 1 : -1;
    switch (field) {
      case "overall_rank": return (a.overall_rank - b.overall_rank) * d;
      case "composite_grade": return (b.composite_grade - a.composite_grade) * d;
      case "ras_score": return ((b.ras_score || 0) - (a.ras_score || 0)) * d;
      case "positional_rank": return ((a.positional_rank || 99) - (b.positional_rank || 99)) * d;
      case "upside_grade": return ((b.upside_grade || 0) - (a.upside_grade || 0)) * d;
      default: return a.overall_rank - b.overall_rank;
    }
  });
}

const SCOPE_LABELS: { key: BoardScope; label: string; limit: number | null }[] = [
  { key: "ALL",    label: "Entire Board", limit: null },
  { key: "TOP100", label: "Top 100",      limit: 100  },
  { key: "TOP50",  label: "Top 50",       limit: 50   },
  { key: "TOP30",  label: "Top 30",       limit: 30   },
];

export default function BigBoard() {
  const [activeTab, setActiveTab] = useState<Tab>("Big Board");
  const [sideGroup, setSideGroup] = useState<SideGroup>("ALL");
  const [posFilter, setPosFilter] = useState<Position | null>(null);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("overall_rank");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(SEED_PROSPECTS[0]);
  const [compareA, setCompareA] = useState<Prospect | null>(SEED_PROSPECTS[0]);
  const [compareB, setCompareB] = useState<Prospect | null>(SEED_PROSPECTS[1]);
  const [showMobilePanel, setShowMobilePanel] = useState(false);

  // ── MY BOARD STATE ──────────────────────────────────────────────
  const [myBoardMode, setMyBoardMode] = useState(false);
  const [myBoardScope, setMyBoardScope] = useState<BoardScope>("ALL");
  const [myBoard, setMyBoard] = useState<Prospect[]>([]);
  const [showScopeModal, setShowScopeModal] = useState(false);
  const [importStatus, setImportStatus] = useState<{ type: "success" | "warn" | "error"; text: string } | null>(null);
  const dragSrc = useRef<number | null>(null);
  const dragOver = useRef<number | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  // Persist my board to localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("dg_myboard");
      if (saved) {
        const { scope, ids } = JSON.parse(saved) as { scope: BoardScope; ids: string[] };
        const rehydrated = ids
          .map((id) => SEED_PROSPECTS.find((p) => p.id === id))
          .filter(Boolean) as Prospect[];
        if (rehydrated.length > 0) {
          setMyBoard(rehydrated);
          setMyBoardScope(scope);
        }
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (myBoard.length > 0) {
      try {
        localStorage.setItem("dg_myboard", JSON.stringify({
          scope: myBoardScope,
          ids: myBoard.map((p) => p.id),
        }));
      } catch { /* ignore */ }
    }
  }, [myBoard, myBoardScope]);

  function initMyBoard(scope: BoardScope) {
    const base = [...SEED_PROSPECTS].sort((a, b) => a.overall_rank - b.overall_rank);
    const scopeDef = SCOPE_LABELS.find((s) => s.key === scope)!;
    const limited = scopeDef.limit ? base.slice(0, scopeDef.limit) : base;
    setMyBoard(limited);
    setMyBoardScope(scope);
    setMyBoardMode(true);
    setShowScopeModal(false);
  }

  function resetMyBoard() {
    initMyBoard(myBoardScope);
  }

  function exitMyBoard() {
    setMyBoardMode(false);
  }

  function moveUp(i: number) {
    if (i === 0) return;
    const next = [...myBoard];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    setMyBoard(next);
  }

  function moveDown(i: number) {
    if (i === myBoard.length - 1) return;
    const next = [...myBoard];
    [next[i], next[i + 1]] = [next[i + 1], next[i]];
    setMyBoard(next);
  }

  function handleDragStart(i: number) {
    dragSrc.current = i;
  }

  function handleDragEnter(i: number) {
    dragOver.current = i;
    if (dragSrc.current === null || dragSrc.current === i) return;
    const next = [...myBoard];
    const [moved] = next.splice(dragSrc.current, 1);
    next.splice(i, 0, moved);
    dragSrc.current = i;
    setMyBoard(next);
  }

  function handleDragEnd() {
    dragSrc.current = null;
    dragOver.current = null;
  }

  function exportCSV() {
    const header = "Custom Rank,Name,Position,School,Composite Grade,Overall Rank (Consensus)";
    const rows = myBoard.map((p, i) =>
      `${i + 1},"${p.name}",${p.position},"${p.school}",${p.composite_grade},${p.overall_rank}`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-big-board-2026.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = (ev.target?.result as string) || "";
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (lines.length < 2) {
          setImportStatus({ type: "error", text: "CSV needs a header row and at least one player." });
          return;
        }
        const headers = parseCSVRow(lines[0]).map((h) => h.toLowerCase().trim());
        const nameIdx = headers.findIndex((h) => h === "name");
        if (nameIdx === -1) {
          setImportStatus({ type: "error", text: "CSV must contain a 'Name' column header." });
          return;
        }
        // Custom rank column — try several common names
        const rankIdx = headers.findIndex((h) =>
          h === "custom rank" || h === "rank" || h === "custom_rank" || h === "#"
        );
        // Parse data rows
        const rows: { name: string; rank: number }[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCSVRow(lines[i]);
          if (cols.length <= nameIdx) continue;
          const name = cols[nameIdx].trim();
          const rank = rankIdx >= 0 ? parseInt(cols[rankIdx]) || i : i;
          if (name) rows.push({ name, rank });
        }
        rows.sort((a, b) => a.rank - b.rank);
        // Match to SEED_PROSPECTS by name (case-insensitive, trimmed)
        const matched: Prospect[] = [];
        const seenIds = new Set<string>();
        const unmatched: string[] = [];
        for (const row of rows) {
          const found = SEED_PROSPECTS.find(
            (p) => p.name.toLowerCase() === row.name.toLowerCase()
          );
          if (found && !seenIds.has(found.id)) {
            matched.push(found);
            seenIds.add(found.id);
          } else if (!found) {
            unmatched.push(row.name);
          }
        }
        if (matched.length === 0) {
          setImportStatus({ type: "error", text: "No matching players found. Make sure names match exactly (e.g. 'Cam Ward')." });
          return;
        }
        setMyBoard(matched);
        setMyBoardMode(true);
        if (unmatched.length > 0) {
          const preview = unmatched.slice(0, 3).join(", ") + (unmatched.length > 3 ? `… +${unmatched.length - 3}` : "");
          setImportStatus({ type: "warn", text: `Imported ${matched.length} players. ${unmatched.length} name(s) not recognized: ${preview}` });
        } else {
          setImportStatus({ type: "success", text: `Successfully imported ${matched.length} players from ${file.name}` });
        }
      } catch {
        setImportStatus({ type: "error", text: "Failed to parse file. Make sure it is a valid CSV." });
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  }

  const days = daysUntilDraft();

  // Which positions are shown in the pill row based on offense/defense toggle
  const visiblePositions = useMemo(() => {
    if (sideGroup === "OFFENSE") return OFFENSE_POSITIONS;
    if (sideGroup === "DEFENSE") return DEFENSE_POSITIONS;
    if (sideGroup === "SPECIAL") return SPECIAL_POSITIONS;
    return POSITIONS;
  }, [sideGroup]);

  // Full filtered + sorted list
  const filtered = useMemo(() => {
    let list = [...SEED_PROSPECTS];
    if (posFilter) list = list.filter((p) => p.position === posFilter);
    else if (sideGroup === "OFFENSE") list = list.filter((p) => OFFENSE_POSITIONS.includes(p.position));
    else if (sideGroup === "DEFENSE") list = list.filter((p) => DEFENSE_POSITIONS.includes(p.position));
    else if (sideGroup === "SPECIAL") list = list.filter((p) => SPECIAL_POSITIONS.includes(p.position));
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.school.toLowerCase().includes(q) || p.position.toLowerCase().includes(q));
    }
    return defaultSort(list, sortField, sortDir);
  }, [posFilter, sideGroup, search, sortField, sortDir]);

  const handleSort = (field: SortField) => {
    setSortDir(sortField === field && sortDir === "asc" ? "desc" : "asc");
    setSortField(field);
  };

  const handleSideGroup = (g: SideGroup) => {
    setSideGroup(g);
    setPosFilter(null);
  };

  const handlePosFilter = (pos: Position) => {
    setPosFilter(posFilter === pos ? null : pos);
  };

  // Grouped by position for Positional Rankings tab
  const byPosition = useMemo(() => {
    const groups: Record<string, Prospect[]> = {};
    filtered.forEach((p) => {
      if (!groups[p.position]) groups[p.position] = [];
      groups[p.position].push(p);
    });
    Object.keys(groups).forEach((pos) => {
      groups[pos].sort((a, b) => (a.positional_rank || 99) - (b.positional_rank || 99));
    });
    return groups;
  }, [filtered]);

  // Grouped by tier for Tier View tab
  const byTier = useMemo(() => {
    return TIER_LABELS.map((tier) => ({
      ...tier,
      prospects: filtered.filter((p) => p.composite_grade >= tier.min && p.composite_grade <= tier.max),
    }));
  }, [filtered]);

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-56px)]" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>

      {/* ── SCOPE PICKER MODAL ──────────────────────────────────── */}
      {showScopeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
          onClick={() => setShowScopeModal(false)}
        >
          <div
            className="rounded-xl p-6 w-[380px]"
            style={{ background: "var(--panel)", border: "1px solid rgba(0,229,255,0.25)", boxShadow: "0 0 40px rgba(0,229,255,0.15)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base font-black tracking-widest" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--accent)" }}>
                MY BIG BOARD
              </span>
            </div>
            <p className="text-[11px] mb-5" style={{ color: "var(--text2)" }}>
              Choose a scope to start editing. You can drag players to reorder, then export your board as CSV.
              {myBoard.length > 0 && (
                <span style={{ color: "var(--gold)" }}> You have a saved board — selecting a scope will replace it.</span>
              )}
            </p>
            <div className="space-y-2">
              {SCOPE_LABELS.map(({ key, label, limit }) => (
                <button
                  key={key}
                  onClick={() => initMyBoard(key)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-lg transition-all"
                  style={{ background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.18)", color: "var(--text)" }}
                >
                  <span className="font-semibold text-sm" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>{label}</span>
                  <span className="text-[10px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                    {limit ? `${limit} players` : `${SEED_PROSPECTS.length} players`}
                  </span>
                </button>
              ))}
            </div>
            {myBoard.length > 0 && (
              <button
                onClick={() => { setMyBoardMode(true); setShowScopeModal(false); }}
                className="w-full mt-3 py-2 rounded text-xs font-semibold transition-all"
                style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text3)" }}
              >
                Continue Editing Saved Board
              </button>
            )}
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* ── TOP HERO + FILTERS ─────────────────────────────── */}
        <div
          className="px-6 pt-4 pb-3 flex-shrink-0 border-b"
          style={{
            background: "linear-gradient(180deg, rgba(0,229,255,0.04) 0%, transparent 100%)",
            borderColor: "var(--border)",
          }}
        >
          {/* Title row */}
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: "var(--accent)", letterSpacing: "0.15em" }}>
                NFL Draft · 2026
              </div>
              <h1 className="text-2xl font-black tracking-tight leading-none" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>
                2026 NFL Draft <span style={{ color: "var(--accent)" }}>Big Board</span>
              </h1>
            </div>
            <div className="flex gap-5">
              {[
                { label: "Prospects", value: String(SEED_PROSPECTS.length), color: "var(--accent)" },
                { label: "Days Until Draft", value: String(days), color: "var(--accent2)" },
              ].map(({ label, value, color }) => (
                <div key={label} className="text-center">
                  <div className="text-xl font-bold" style={{ color, fontFamily: "var(--font-orbitron, monospace)", textShadow: `0 0 12px ${color}60` }}>
                    {value}
                  </div>
                  <div className="text-[9px] uppercase tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.1em" }}>
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Group toggle + position pills — stacked on mobile, inline on desktop */}
          <div className="flex flex-col gap-2 mb-2.5">
            {/* Row 1: group buttons */}
            <div className="flex items-center gap-2">
              {(["ALL", "OFFENSE", "DEFENSE", "SPECIAL"] as SideGroup[]).map((g) => (
                <button
                  key={g}
                  onClick={() => handleSideGroup(g)}
                  className="px-3 py-1 rounded text-[11px] font-semibold uppercase tracking-wider transition-all"
                  style={{
                    background: sideGroup === g ? "rgba(0,229,255,0.14)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${sideGroup === g ? "rgba(0,229,255,0.4)" : "var(--border)"}`,
                    color: sideGroup === g ? "var(--accent)" : "var(--text3)",
                    letterSpacing: "0.1em",
                  }}
                >
                  {g}
                </button>
              ))}
            </div>

            {/* Row 2: position pills */}
            <div className="flex gap-1.5 flex-wrap">
              {visiblePositions.map((pos) => {
                const { color, bg } = getPositionColor(pos);
                const active = posFilter === pos;
                return (
                  <button
                    key={pos}
                    onClick={() => handlePosFilter(pos)}
                    className="text-[10px] px-2 py-0.5 rounded font-bold transition-all uppercase"
                    style={{
                      color: active ? color : "var(--text3)",
                      background: active ? bg : "rgba(255,255,255,0.03)",
                      border: `1px solid ${active ? `${color}50` : "rgba(255,255,255,0.06)"}`,
                      fontFamily: "var(--font-orbitron, monospace)",
                      letterSpacing: "0.05em",
                    }}
                  >
                    {pos}
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* ── CONTROLS BAR ──────────────────────────────────── */}
        {activeTab === "Big Board" && !myBoardMode && (
          <div
            className="px-6 py-2 border-b flex items-center justify-between gap-4 flex-shrink-0"
            style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
          >
            <div className="flex items-center gap-2">
              <span className="text-[9px] uppercase tracking-widest" style={{ color: "var(--text3)" }}>Sort:</span>
              {([
                { field: "overall_rank" as SortField, label: "OVR" },
                { field: "composite_grade" as SortField, label: "Grade" },
                { field: "ras_score" as SortField, label: "RAS" },
              ]).map(({ field, label }) => (
                <button
                  key={field}
                  onClick={() => handleSort(field)}
                  className="text-[10px] px-2.5 py-1 rounded transition-all"
                  style={{
                    background: sortField === field ? "rgba(0,229,255,0.12)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${sortField === field ? "rgba(0,229,255,0.3)" : "rgba(255,255,255,0.06)"}`,
                    color: sortField === field ? "var(--accent)" : "var(--text3)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Search prospects..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="px-3 py-1.5 rounded text-xs outline-none w-52"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border)", color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)", fontSize: "12px" }}
              />
              <span className="text-[10px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                {filtered.length} prospects
              </span>
              {/* My Board button */}
              <button
                onClick={() => setShowScopeModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all"
                style={{
                  background: "rgba(255,215,0,0.08)",
                  border: "1px solid rgba(255,215,0,0.3)",
                  color: "var(--gold)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.08em",
                  whiteSpace: "nowrap",
                }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                {myBoard.length > 0 ? "Edit My Board" : "Create My Board"}
              </button>
              {/* Import CSV (accessible without entering edit mode) */}
              <button
                onClick={() => importRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid var(--border)",
                  color: "var(--text3)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.08em",
                  whiteSpace: "nowrap",
                }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                Import CSV
              </button>
            </div>
          </div>
        )}

        {/* Hidden CSV file input */}
        <input
          ref={importRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleImportCSV}
        />

        {/* ── MY BOARD MODE TOOLBAR ──────────────────────────── */}
        {myBoardMode && (
          <div
            className="border-b flex-shrink-0"
            style={{ borderColor: "rgba(255,215,0,0.25)", background: "rgba(255,215,0,0.04)" }}
          >
          <div className="px-6 py-2 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--gold)", fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.15em" }}>
                MY BOARD
              </span>
              <div className="w-px h-4" style={{ background: "rgba(255,215,0,0.2)" }} />
              {/* Scope selector */}
              {SCOPE_LABELS.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => initMyBoard(key)}
                  className="text-[10px] px-2.5 py-1 rounded transition-all"
                  style={{
                    background: myBoardScope === key ? "rgba(255,215,0,0.15)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${myBoardScope === key ? "rgba(255,215,0,0.4)" : "rgba(255,255,255,0.08)"}`,
                    color: myBoardScope === key ? "var(--gold)" : "var(--text3)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    fontFamily: "var(--font-barlow, sans-serif)",
                  }}
                >
                  {label}
                </button>
              ))}
              <span className="text-[10px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                {myBoard.length} players · drag to reorder
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={resetMyBoard}
                className="text-[10px] px-2.5 py-1.5 rounded transition-all"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border)", color: "var(--text3)", letterSpacing: "0.06em", textTransform: "uppercase" }}
              >
                Reset
              </button>
              {/* Import CSV */}
              <button
                onClick={() => importRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all"
                style={{
                  background: "rgba(255,215,0,0.08)",
                  border: "1px solid rgba(255,215,0,0.3)",
                  color: "var(--gold)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.08em",
                }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                Import CSV
              </button>
              {/* Export CSV */}
              <button
                onClick={exportCSV}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all"
                style={{
                  background: "rgba(0,229,255,0.1)",
                  border: "1px solid rgba(0,229,255,0.3)",
                  color: "var(--accent)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.08em",
                }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Export CSV
              </button>
              <button
                onClick={exitMyBoard}
                className="text-[10px] px-2.5 py-1.5 rounded transition-all"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border)", color: "var(--text3)", letterSpacing: "0.06em", textTransform: "uppercase" }}
              >
                ✕ Exit
              </button>
            </div>
          </div>
          {/* Import status banner */}
          {importStatus && (
            <div
              className="px-6 py-1.5 flex items-center justify-between text-[11px]"
              style={{
                background: importStatus.type === "error"
                  ? "rgba(255,60,60,0.08)"
                  : importStatus.type === "warn"
                  ? "rgba(255,215,0,0.08)"
                  : "rgba(0,229,255,0.08)",
                borderTop: `1px solid ${importStatus.type === "error" ? "rgba(255,60,60,0.2)" : importStatus.type === "warn" ? "rgba(255,215,0,0.2)" : "rgba(0,229,255,0.2)"}`,
                color: importStatus.type === "error"
                  ? "#ff6b6b"
                  : importStatus.type === "warn"
                  ? "var(--gold)"
                  : "var(--accent)",
              }}
            >
              <span>
                {importStatus.type === "error" ? "⚠ " : importStatus.type === "warn" ? "⚠ " : "✓ "}
                {importStatus.text}
              </span>
              <button
                onClick={() => setImportStatus(null)}
                className="ml-4 opacity-60 hover:opacity-100 transition-opacity text-[10px]"
              >
                ✕
              </button>
            </div>
          )}
          </div>
        )}

        {/* ── TAB CONTENT ────────────────────────────────────── */}
        <div className="flex-1 overflow-hidden">

          {/* MY BOARD DRAG LIST */}
          {myBoardMode && (
            <div className="h-full overflow-y-auto">
              {/* Column headers */}
              <div
                className="sticky top-0 z-10 flex items-center gap-3 px-4 py-2 border-b text-[9px] uppercase tracking-widest select-none"
                style={{ background: "var(--bg2)", borderColor: "var(--border)", color: "var(--text3)" }}
              >
                <span className="w-6 text-center">⠿</span>
                <span className="w-8 text-center">Rank</span>
                <span className="w-10">Pos</span>
                <span className="flex-1">Name</span>
                <span className="w-28 hidden sm:block">School</span>
                <span className="w-14 text-center">Grade</span>
                <span className="w-14 text-center">Consensus</span>
                <span className="w-14 text-center">Move</span>
              </div>

              {myBoard.map((p, i) => {
                const { color, bg } = getPositionColor(p.position);
                const gradeColor = getGradeColor(p.composite_grade);
                const rankDiff = p.overall_rank - (i + 1);
                return (
                  <div
                    key={p.id}
                    draggable
                    onDragStart={() => handleDragStart(i)}
                    onDragEnter={() => handleDragEnter(i)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => e.preventDefault()}
                    onClick={() => setSelectedProspect(p)}
                    className="flex items-center gap-3 px-4 py-2.5 border-b transition-all cursor-grab active:cursor-grabbing select-none"
                    style={{
                      borderColor: "var(--border)",
                      background: selectedProspect?.id === p.id ? "rgba(0,229,255,0.06)" : i % 2 === 0 ? "var(--bg2)" : "var(--bg)",
                    }}
                  >
                    {/* Drag handle */}
                    <span className="w-6 text-center text-[14px] opacity-30 hover:opacity-70 transition-opacity" style={{ color: "var(--text3)" }}>
                      ⠿
                    </span>

                    {/* Custom rank */}
                    <span className="w-8 text-center text-xs font-bold" style={{ color: "var(--gold)", fontFamily: "var(--font-space-mono, monospace)" }}>
                      {i + 1}
                    </span>

                    {/* Position badge */}
                    <span
                      className="w-10 text-center text-[9px] font-bold px-1 py-0.5 rounded"
                      style={{ color, background: bg, border: `1px solid ${color}30`, fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.04em" }}
                    >
                      {p.position}
                    </span>

                    {/* Name */}
                    <span className="flex-1 text-sm font-semibold truncate" style={{ color: "var(--text)" }}>
                      {p.name}
                    </span>

                    {/* School */}
                    <span className="w-28 text-xs truncate hidden sm:block" style={{ color: "var(--text2)" }}>
                      {p.school}
                    </span>

                    {/* Composite grade */}
                    <span className="w-14 text-center text-xs font-bold" style={{ color: gradeColor, fontFamily: "var(--font-space-mono, monospace)" }}>
                      {p.composite_grade}
                    </span>

                    {/* Consensus rank + delta */}
                    <div className="w-14 flex items-center justify-center gap-1">
                      <span className="text-xs" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                        #{p.overall_rank}
                      </span>
                      {rankDiff !== 0 && (
                        <span
                          className="text-[9px] font-bold"
                          style={{ color: rankDiff > 0 ? "var(--accent3)" : "var(--gold)" }}
                        >
                          {rankDiff > 0 ? `▲${rankDiff}` : `▼${Math.abs(rankDiff)}`}
                        </span>
                      )}
                    </div>

                    {/* Up / Down buttons */}
                    <div className="w-14 flex items-center justify-center gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); moveUp(i); }}
                        disabled={i === 0}
                        className="w-5 h-5 rounded flex items-center justify-center transition-all"
                        style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: i === 0 ? "var(--text3)" : "var(--text2)", opacity: i === 0 ? 0.3 : 1 }}
                      >
                        <svg width="8" height="8" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="2 8 6 4 10 8"/>
                        </svg>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); moveDown(i); }}
                        disabled={i === myBoard.length - 1}
                        className="w-5 h-5 rounded flex items-center justify-center transition-all"
                        style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: i === myBoard.length - 1 ? "var(--text3)" : "var(--text2)", opacity: i === myBoard.length - 1 ? 0.3 : 1 }}
                      >
                        <svg width="8" height="8" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="2 4 6 8 10 4"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Footer hint */}
              <div className="px-4 py-4 text-center text-[10px]" style={{ color: "var(--text3)" }}>
                Drag rows to reorder · Click ▲▼ for precise moves · Changes auto-saved locally
              </div>
            </div>
          )}

          {/* BIG BOARD TABLE */}
          {activeTab === "Big Board" && !myBoardMode && (
            <ProspectTable
              prospects={filtered}
              selectedId={selectedProspect?.id}
              onSelect={(p) => { setSelectedProspect(p); setCompareA(p); setShowMobilePanel(true); }}
              sortField={sortField}
              onSort={handleSort}
            />
          )}

          {/* POSITIONAL RANKINGS */}
          {activeTab === "Positional Rankings" && (
            <div className="overflow-y-auto h-full p-6 space-y-8">
              {Object.entries(byPosition).map(([pos, prospects]) => {
                const { color, bg } = getPositionColor(pos as Position);
                return (
                  <div key={pos}>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-xs font-bold px-2.5 py-1 rounded" style={{ color, background: bg, border: `1px solid ${color}40`, fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.08em" }}>
                        {pos}
                      </span>
                      <span className="text-[10px] uppercase tracking-widest" style={{ color: "var(--text3)" }}>
                        {prospects.length} prospect{prospects.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {prospects.map((p, i) => (
                        <div
                          key={p.id}
                          onClick={() => setSelectedProspect(p)}
                          className="flex items-center gap-4 px-4 py-2.5 rounded cursor-pointer transition-all hover:bg-white/5"
                          style={{ background: selectedProspect?.id === p.id ? "rgba(0,229,255,0.07)" : "var(--panel)", border: `1px solid ${selectedProspect?.id === p.id ? "rgba(0,229,255,0.2)" : "var(--border)"}` }}
                        >
                          <span className="w-5 text-center text-xs font-bold" style={{ color, fontFamily: "var(--font-space-mono, monospace)" }}>
                            {i + 1}
                          </span>
                          <span className="flex-1 text-sm font-semibold" style={{ color: "var(--text)" }}>{p.name}</span>
                          <span className="text-xs" style={{ color: "var(--text2)" }}>{p.school}</span>
                          <div className="w-32">
                            <GradeBar grade={p.composite_grade} height={3} />
                          </div>
                          <span className="text-xs font-bold w-8 text-right" style={{ color: getGradeColor(p.composite_grade), fontFamily: "var(--font-space-mono, monospace)" }}>
                            {p.composite_grade}
                          </span>
                          <span className="text-[10px] w-8 text-right" style={{ color: "var(--text3)" }}>
                            #{p.overall_rank}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TIER VIEW */}
          {activeTab === "Tier View" && (
            <div className="overflow-y-auto h-full p-6 space-y-6">
              {byTier.filter((t) => t.prospects.length > 0).map((tier) => (
                <div key={tier.label}>
                  <div
                    className="flex items-center gap-3 mb-3 pb-2 border-b"
                    style={{ borderColor: tier.color + "30" }}
                  >
                    <div className="w-1.5 h-5 rounded-full" style={{ background: tier.color }} />
                    <span className="text-sm font-black uppercase tracking-widest" style={{ color: tier.color, fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.15em" }}>
                      {tier.label}
                    </span>
                    <span className="text-xs" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                      Grades {tier.min}–{tier.max === 100 ? "100" : tier.max}
                    </span>
                    <span className="ml-auto text-[10px]" style={{ color: "var(--text3)" }}>
                      {tier.prospects.length} players
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {tier.prospects.map((p) => {
                      const { color, bg } = getPositionColor(p.position);
                      return (
                        <div
                          key={p.id}
                          onClick={() => setSelectedProspect(p)}
                          className="flex items-center gap-3 px-4 py-2.5 rounded cursor-pointer transition-all hover:bg-white/5"
                          style={{ background: selectedProspect?.id === p.id ? "rgba(0,229,255,0.07)" : "var(--panel)", border: `1px solid ${selectedProspect?.id === p.id ? "rgba(0,229,255,0.2)" : "var(--border)"}` }}
                        >
                          <span className="text-xs font-bold w-6 text-center" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                            {p.overall_rank}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded font-bold" style={{ color, background: bg, border: `1px solid ${color}30`, fontFamily: "var(--font-orbitron, monospace)", fontSize: "9px", letterSpacing: "0.06em" }}>
                            {p.position}
                          </span>
                          <span className="flex-1 text-sm font-semibold truncate" style={{ color: "var(--text)" }}>{p.name}</span>
                          <span className="text-xs" style={{ color: "var(--text2)" }}>{p.school}</span>
                          <span className="text-xs font-bold" style={{ color: tier.color, fontFamily: "var(--font-space-mono, monospace)" }}>
                            {p.composite_grade}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* COMPARISONS */}
          {activeTab === "Comparisons" && (
            <div className="overflow-y-auto h-full p-6">
              <div className="grid grid-cols-2 gap-6 max-w-4xl">
                {/* Select dropdowns */}
                {([["A", compareA, setCompareA], ["B", compareB, setCompareB]] as const).map(([label, selected, setSelected]) => (
                  <div key={String(label)}>
                    <div className="text-[9px] uppercase tracking-widest mb-2" style={{ color: "var(--text3)" }}>
                      Prospect {label}
                    </div>
                    <select
                      value={selected?.id || ""}
                      onChange={(e) => {
                        const p = SEED_PROSPECTS.find((x) => x.id === e.target.value);
                        if (p) (setSelected as (p: Prospect) => void)(p);
                      }}
                      className="w-full px-3 py-2 rounded text-sm outline-none mb-4"
                      style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)" }}
                    >
                      {SEED_PROSPECTS.map((p) => (
                        <option key={p.id} value={p.id}>#{p.overall_rank} — {p.name} ({p.position}, {p.school})</option>
                      ))}
                    </select>

                    {selected && (
                      <div className="rounded-lg p-4 space-y-3" style={{ background: "var(--panel)", border: "1px solid var(--border)" }}>
                        <div className="flex items-center gap-2 mb-3">
                          <PositionBadge position={selected.position} size="md" />
                          <div>
                            <div className="font-bold text-base" style={{ color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)" }}>{selected.name}</div>
                            <div className="text-xs" style={{ color: "var(--text3)" }}>{selected.school} · #{selected.overall_rank} Overall</div>
                          </div>
                        </div>
                        {[
                          { label: "Composite Grade", value: selected.composite_grade },
                          { label: "Floor Grade", value: selected.floor_grade || 0 },
                        ].map(({ label, value }) => (
                          <div key={label}>
                            <div className="flex justify-between text-xs mb-1">
                              <span style={{ color: "var(--text2)" }}>{label}</span>
                              <span style={{ color: getGradeColor(value), fontFamily: "var(--font-space-mono, monospace)" }}>{value}</span>
                            </div>
                            <GradeBar grade={value} showLabel={false} height={4} />
                          </div>
                        ))}
                        <div className="grid grid-cols-3 gap-2 pt-2">
                          {[
                            { label: "HT", value: formatHeight(selected.height_in) },
                            { label: "WT", value: selected.weight_lbs ? `${selected.weight_lbs}` : "—" },
                            { label: "40", value: formatForty(selected.forty_time) },
                            { label: "RAS", value: formatRAS(selected.ras_score) },
                            { label: "PFF", value: selected.pff_grade ? String(selected.pff_grade) : "—" },
                            { label: "PROJ", value: selected.round_projection || "—" },
                          ].map(({ label, value }) => (
                            <div key={label} className="text-center p-2 rounded" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
                              <div className="text-[9px] uppercase" style={{ color: "var(--text3)" }}>{label}</div>
                              <div className="text-xs font-bold" style={{ color: "var(--text2)", fontFamily: "var(--font-space-mono, monospace)" }}>{value}</div>
                            </div>
                          ))}
                        </div>
                        {selected.player_comp && (
                          <div className="text-xs pt-1">
                            <span style={{ color: "var(--text3)" }}>Comp: </span>
                            <span style={{ color: "var(--gold)", fontStyle: "italic" }}>{selected.player_comp}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── BOTTOM ANALYTICS STRIP ─────────────────────────── */}
        <div className="px-6 py-2 border-t flex items-center gap-8 flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
          {[
            { label: "Prospects", value: String(SEED_PROSPECTS.length), color: "var(--accent)" },
            { label: "Consensus #1", value: SEED_PROSPECTS[0]?.name.split(" ").slice(-1)[0] || "—", color: "var(--accent3)" },
            { label: "Days Until Draft", value: `${days}d`, color: "var(--text2)" },
          ].map(({ label, value, color }) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="text-[9px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>{label}:</span>
              <span className="text-[11px] font-bold" style={{ color, fontFamily: "var(--font-space-mono, monospace)" }}>{value}</span>
            </div>
          ))}
          {myBoardMode && myBoard.length > 0 && (
            <div className="ml-auto flex items-center gap-1.5">
              <span className="text-[9px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>My Board:</span>
              <span className="text-[11px] font-bold" style={{ color: "var(--gold)", fontFamily: "var(--font-space-mono, monospace)" }}>
                {myBoard.length} players · #{1} {myBoard[0]?.name.split(" ").slice(-1)[0]}
              </span>
            </div>
          )}
        </div>
      </main>

      {/* ── RIGHT PANEL (desktop) ──────────────────────────────── */}
      <aside className="hidden md:flex w-[300px] flex-shrink-0 border-l flex-col overflow-hidden" style={{ background: "var(--bg2)", borderColor: "var(--border)" }}>
        <div className="px-4 py-3 border-b flex items-center justify-between flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
          <span className="text-[9px] uppercase tracking-widest font-semibold" style={{ color: "var(--accent)", letterSpacing: "0.15em" }}>
            Prospect Details
          </span>
          <div className="flex gap-1">
            <div className="w-2 h-2 rounded-full" style={{ background: "var(--accent2)" }} />
            <div className="w-2 h-2 rounded-full" style={{ background: "var(--gold)" }} />
            <div className="w-2 h-2 rounded-full" style={{ background: "var(--accent3)" }} />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <RightPanel prospect={selectedProspect} />
        </div>
      </aside>

      {/* ── MOBILE BOTTOM SHEET ────────────────────────────────── */}
      {showMobilePanel && selectedProspect && (
        <div
          className="md:hidden fixed inset-0 z-40"
          style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
          onClick={() => setShowMobilePanel(false)}
        >
          <div
            className="absolute bottom-0 left-0 right-0 rounded-t-2xl overflow-hidden flex flex-col"
            style={{ maxHeight: "82vh", background: "var(--bg2)", border: "1px solid var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sheet header */}
            <div
              className="flex items-center justify-between px-4 py-3 flex-shrink-0 border-b"
              style={{ background: "var(--bg)", borderColor: "var(--border)" }}
            >
              <span className="text-[9px] uppercase tracking-widest font-semibold" style={{ color: "var(--accent)", letterSpacing: "0.15em" }}>
                Prospect Details
              </span>
              <button
                onClick={() => setShowMobilePanel(false)}
                className="flex items-center justify-center w-7 h-7 rounded-full text-base leading-none"
                style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text3)" }}
              >
                ×
              </button>
            </div>
            {/* Sheet content */}
            <div className="flex-1 overflow-y-auto">
              <RightPanel prospect={selectedProspect} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
