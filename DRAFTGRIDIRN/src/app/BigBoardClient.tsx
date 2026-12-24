"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import {
  Prospect, SortField, Position, POSITIONS,
  OFFENSE_POSITIONS, DEFENSE_POSITIONS, SPECIAL_POSITIONS,
} from "@/types";
import { BOARD_SOURCES, SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import { alpha, downloadCsv, formatDay, getPositionColor, getGradeColor } from "@/lib/utils";
import { useDaysUntilDraft } from "@/hooks/useDaysUntilDraft";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import Headshot from "@/components/ui/Headshot";
import BoardExplainer from "@/components/prospect/BoardExplainer";
import { PhoneFilters, PhoneMenu } from "@/components/prospect/PhoneBoardTools";
import SharePicture, { type PictureChoice } from "@/components/ui/SharePicture";
import PhoneMyBoardRow from "@/components/prospect/PhoneMyBoardRow";
import ProspectTable from "@/components/prospect/ProspectTable";
import RightPanel from "@/components/prospect/RightPanel";
import { ChevronDownIcon, ChevronUpIcon, CloseIcon, DownloadIcon, GripIcon, PencilIcon, UploadIcon } from "@/components/ui/icons";

type SideGroup = "ALL" | "OFFENSE" | "DEFENSE" | "SPECIAL";
type BoardScope = "ALL" | "TOP100" | "TOP50" | "TOP30";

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

const BOARD_KEY = `dg_myboard_${DRAFT_YEAR}`;
const UPDATED = formatDay(BOARD_SOURCES.refreshed);

export default function BigBoard() {
  const [sideGroup, setSideGroup] = useState<SideGroup>("ALL");
  const [posFilter, setPosFilter] = useState<Position | null>(null);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("overall_rank");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(SEED_PROSPECTS[0]);
  const [showMobilePanel, setShowMobilePanel] = useState(false);

  // ── MY BOARD STATE ──────────────────────────────────────────────
  const [myBoardMode, setMyBoardMode] = useState(false);
  const [myBoardScope, setMyBoardScope] = useState<BoardScope>("ALL");
  const [myBoard, setMyBoard] = useState<Prospect[]>([]);
  const [showScopeModal, setShowScopeModal] = useState(false);
  const [importStatus, setImportStatus] = useState<{ type: "success" | "warn" | "error"; text: string } | null>(null);
  const dragSrc = useRef<number | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  // Persist my board to localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(BOARD_KEY);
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
        localStorage.setItem(BOARD_KEY, JSON.stringify({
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

  /** Puts a player at a place, starting at 1, and shifts the others. */
  function moveTo(i: number, place: number) {
    const next = [...myBoard];
    const [moved] = next.splice(i, 1);
    next.splice(place - 1, 0, moved);
    setMyBoard(next);
  }

  function handleDragStart(i: number) {
    dragSrc.current = i;
  }

  function handleDragEnter(i: number) {
    if (dragSrc.current === null || dragSrc.current === i) return;
    const next = [...myBoard];
    const [moved] = next.splice(dragSrc.current, 1);
    next.splice(i, 0, moved);
    dragSrc.current = i;
    setMyBoard(next);
  }

  function handleDragEnd() {
    dragSrc.current = null;
  }

  function exportCSV() {
    downloadCsv(`my-big-board-${DRAFT_YEAR}.csv`, [
      ["Custom Rank", "Name", "Position", "School", "Composite Grade", "Overall Rank (Consensus)"],
      ...myBoard.map((p, i) => [i + 1, p.name, p.position, p.school, p.composite_grade, p.overall_rank]),
    ]);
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
          setImportStatus({ type: "error", text: `No matching players found. Make sure names match exactly (e.g. '${SEED_PROSPECTS[0].name}').` });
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

  const days = useDaysUntilDraft();
  const stats = [
    { label: "Prospects", value: String(SEED_PROSPECTS.length), color: "var(--accent)" },
    ...(days === null ? [] : [{ label: "Days Until Draft", value: String(days), color: "var(--accent2)" }]),
  ];

  useEscapeKey(showScopeModal, () => setShowScopeModal(false));
  useEscapeKey(showMobilePanel, () => setShowMobilePanel(false));

  // The page itself scrolls on phones, so it is held still behind the open details.
  useEffect(() => {
    if (!showMobilePanel) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [showMobilePanel]);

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

  /** The full board as it is filtered and sorted right now. */
  function exportProspects() {
    downloadCsv(`draft-gridiron-prospects-${DRAFT_YEAR}.csv`, [
      [
        "Rank", "Name", "Position", "Pos Rank", "School", "Conference", "Composite Grade", "Round Projection",
        "Height (in)", "Weight (lbs)", "40-Yard", "RAS", "Vertical (in)", "Broad Jump (in)", "3-Cone", "Shuttle",
        "Bench Press", "Player Comp",
      ],
      ...filtered.map((p) => [
        p.overall_rank, p.name, p.position, p.positional_rank ?? "", p.school, p.conference ?? "", p.composite_grade,
        p.round_projection ?? "", p.height_in ?? "", p.weight_lbs ?? "", p.forty_time ?? "", p.ras_score ?? "",
        p.vertical_in ?? "", p.broad_jump_in ?? "", p.three_cone ?? "", p.shuttle ?? "", p.bench_press ?? "",
        p.player_comp ?? "",
      ]),
    ]);
  }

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

  const boardSizes = [10, 20, 32].filter((size) => size <= myBoard.length);
  const boardPictures: PictureChoice[] = (boardSizes.length ? boardSizes : [myBoard.length]).map((size) => ({
    label: `Top ${size}`,
    picture: () => ({
      title: "My Big Board",
      subtitle: `My top ${size} for the ${DRAFT_YEAR} NFL Draft`,
      rows: myBoard.slice(0, size).map((player, i) => ({ number: i + 1, player })),
    }),
  }));
  const boardMessage = `My ${DRAFT_YEAR} NFL Draft big board, made on Draft Gridiron.`;

  /** On phones the list can be scrolled far down when a filter shortens it. */
  const backToTop = () => window.scrollTo({ top: 0 });

  const handlePhoneShow = (value: string) => {
    const isGroup = value === "ALL" || value === "OFFENSE" || value === "DEFENSE" || value === "SPECIAL";
    setSideGroup(isGroup ? value : "ALL");
    setPosFilter(isGroup ? null : value as Position);
    backToTop();
  };

  return (
    <div className="flex flex-col md:flex-row md:h-[calc(100vh-56px)]" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>

      {/* ── SCOPE PICKER MODAL ──────────────────────────────────── */}
      {showScopeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
          onClick={() => setShowScopeModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="My Big Board"
            className="rounded-xl p-6 w-[380px] max-w-[calc(100vw-32px)]"
            style={{ background: "var(--panel)", border: "1px solid rgba(0,229,255,0.25)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base font-black tracking-widest" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--accent)" }}>
                MY BIG BOARD
              </span>
            </div>
            <p className="text-base md:text-[13px] leading-snug mb-5" style={{ color: "var(--text2)" }}>
              Pick how many players to start with, then put them in your own order. It saves in this browser.
              {myBoard.length > 0 && (
                <span style={{ color: "var(--gold)" }}> This replaces the board you have saved.</span>
              )}
            </p>
            <div className="space-y-2">
              {SCOPE_LABELS.map(({ key, label, limit }) => (
                <button
                  key={key}
                  onClick={() => initMyBoard(key)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-lg transition"
                  style={{ background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.18)", color: "var(--text)" }}
                >
                  <span className="font-semibold text-sm" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>{label}</span>
                  <span className="text-[11px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                    {limit ? `${limit} players` : `${SEED_PROSPECTS.length} players`}
                  </span>
                </button>
              ))}
            </div>
            {myBoard.length > 0 && (
              <button
                onClick={() => { setMyBoardMode(true); setShowScopeModal(false); }}
                className="w-full mt-3 min-h-[44px] rounded text-base md:text-xs font-semibold transition"
                style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text3)" }}
              >
                Keep my saved board
              </button>
            )}
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col md:overflow-hidden min-w-0">

        {/* ── TOP HERO + FILTERS ─────────────────────────────── */}
        <div
          className="relative px-4 md:px-6 pt-4 pb-1.5 md:pb-3 flex-shrink-0 md:border-b"
          style={{
            borderColor: "var(--border)",
          }}
        >
          {/* Title row */}
          <div className="flex items-start justify-between gap-3 md:mb-3">
            <div>
              <h1 className="text-2xl max-[359px]:text-lg font-black tracking-tight leading-none" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>
                {myBoardMode && <span className="md:hidden">My </span>}
                <span className={myBoardMode ? "hidden md:inline" : undefined}>{DRAFT_YEAR} </span>
                <span className="hidden md:inline">NFL Draft </span><span style={{ color: "var(--accent)" }}>Big Board</span>
              </h1>
              {myBoardMode && (
                <p className="md:hidden mt-2 pb-2 text-base leading-tight" style={{ color: "var(--text2)" }}>
                  {myBoard.length} players, saved in this browser
                </p>
              )}
              <div className={`${myBoardMode ? "hidden md:flex" : "flex"} flex-wrap items-center gap-x-3 mt-1`}>
                <p className="w-full md:w-auto mt-1 md:mt-0 text-base leading-tight md:text-xs md:leading-4 text-[var(--text2)] md:text-[var(--text3)]">
                  <span className="hidden md:inline">Consensus of </span>{BOARD_SOURCES.boards} boards, updated {UPDATED}
                </p>
                <BoardExplainer />
                {days !== null && <p className="md:hidden text-base" style={{ color: "var(--text2)" }}>{days} days to the draft</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (myBoardMode) exitMyBoard();
                else if (myBoard.length > 0) setMyBoardMode(true);
                else setShowScopeModal(true);
                backToTop();
              }}
              className="md:hidden absolute right-4 top-2.5 min-h-[44px] rounded-lg px-3.5 text-[17px] font-bold"
              style={{ background: "color-mix(in srgb, var(--gold) 12%, transparent)", color: "var(--gold)" }}
            >
              {myBoardMode ? "Done" : "My board"}
            </button>
            <div className="hidden md:flex gap-5">
              {stats.map(({ label, value, color }) => (
                <div key={label} className="text-center">
                  <div className="text-xl font-bold" style={{ color, fontFamily: "var(--font-orbitron, monospace)" }}>
                    {value}
                  </div>
                  <div className="text-[11px] uppercase tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.1em" }}>
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Group toggle + position pills — stacked on mobile, inline on desktop */}
          <div className="hidden md:flex flex-col gap-2 mb-2.5">
            {/* Row 1: group buttons */}
            <div className="flex items-center gap-2">
              {(["ALL", "OFFENSE", "DEFENSE", "SPECIAL"] as SideGroup[]).map((g) => (
                <button
                  key={g}
                  onClick={() => handleSideGroup(g)}
                  className="px-3 py-1 rounded text-[11px] font-semibold uppercase tracking-wider transition"
                  style={{
                    background: sideGroup === g ? "rgba(0,229,255,0.14)" : "var(--tint)",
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
                    className="text-[11px] px-2 py-0.5 rounded font-bold transition uppercase"
                    style={{
                      color: active ? color : "var(--text3)",
                      background: active ? bg : "var(--tint)",
                      border: `1px solid ${active ? alpha(color, 31) : "var(--border)"}`,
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

        {/* ── PHONE: one row that stays on screen ───────────── */}
        <div
          className="md:hidden sticky top-14 z-20 flex items-center gap-2 border-b px-4 py-2"
          style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
        >
          {myBoardMode
            ? <p className="flex-1 text-[17px] leading-tight" style={{ color: "var(--text2)" }}>Tap a number or use the arrows.</p>
            : (
              <PhoneFilters
                search={search}
                onSearch={(text) => { setSearch(text); backToTop(); }}
                show={posFilter ?? sideGroup}
                onShow={handlePhoneShow}
              />
            )}
          {myBoardMode && (
            <SharePicture
              choices={boardPictures}
              message={boardMessage}
              className="flex h-11 flex-shrink-0 items-center gap-2 rounded-lg px-4 text-[17px] font-bold"
              style={{ background: "var(--accent)", color: "var(--bg)" }}
            />
          )}
          <PhoneMenu
            onStartOver={myBoardMode ? () => setShowScopeModal(true) : undefined}
            onUpload={() => importRef.current?.click()}
            onDownload={myBoardMode ? exportCSV : exportProspects}
          />
        </div>

        {/* ── CONTROLS BAR ──────────────────────────────────── */}
        {!myBoardMode && (
          <div
            className="px-4 md:px-6 py-2 border-b hidden md:flex flex-wrap items-center justify-between gap-x-4 gap-y-2 flex-shrink-0"
            style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
          >
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-widest" style={{ color: "var(--text3)" }}>Sort:</span>
              {([
                { field: "overall_rank" as SortField, label: "OVR" },
                { field: "composite_grade" as SortField, label: "Grade" },
                { field: "ras_score" as SortField, label: "RAS" },
              ]).map(({ field, label }) => (
                <button
                  key={field}
                  onClick={() => handleSort(field)}
                  className="text-[11px] px-2.5 py-1 rounded transition"
                  style={{
                    background: sortField === field ? "rgba(0,229,255,0.12)" : "var(--tint)",
                    border: `1px solid ${sortField === field ? "rgba(0,229,255,0.3)" : "var(--tint)"}`,
                    color: sortField === field ? "var(--accent)" : "var(--text3)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 md:gap-3">
              <input
                type="text"
                placeholder="Search prospects…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="px-3 py-1.5 rounded text-xs w-52"
                style={{ background: "var(--tint)", border: "1px solid var(--border)", color: "var(--text)", fontFamily: "var(--font-barlow, sans-serif)", fontSize: "12px" }}
              />
              <span className="text-[11px] whitespace-nowrap" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                {filtered.length} prospects
              </span>
              {/* My Board button */}
              <button
                onClick={() => setShowScopeModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition"
                style={{
                  background: "rgba(255,215,0,0.08)",
                  border: "1px solid rgba(255,215,0,0.3)",
                  color: "var(--gold)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.08em",
                  whiteSpace: "nowrap",
                }}
              >
                <PencilIcon />
                {myBoard.length > 0 ? "Edit My Board" : "Create My Board"}
              </button>
              {/* Import CSV (accessible without entering edit mode) */}
              <button
                onClick={() => importRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition"
                style={{
                  background: "var(--tint)",
                  border: "1px solid var(--border)",
                  color: "var(--text3)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.08em",
                  whiteSpace: "nowrap",
                }}
              >
                <UploadIcon />
                Import CSV
              </button>
              <button
                onClick={exportProspects}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition"
                style={{
                  background: "var(--tint)",
                  border: "1px solid var(--border)",
                  color: "var(--text3)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.08em",
                  whiteSpace: "nowrap",
                }}
              >
                <DownloadIcon />
                Export CSV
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
            className="hidden md:block border-b flex-shrink-0"
            style={{ borderColor: "rgba(255,215,0,0.25)", background: "rgba(255,215,0,0.04)" }}
          >
          <div className="px-4 md:px-6 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-2 md:gap-3">
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: "var(--gold)", fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.15em" }}>
                MY BOARD
              </span>
              <div className="w-px h-4" style={{ background: "rgba(255,215,0,0.2)" }} />
              {/* Scope selector */}
              {SCOPE_LABELS.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => initMyBoard(key)}
                  className="text-[11px] px-2.5 py-1 rounded transition"
                  style={{
                    background: myBoardScope === key ? "rgba(255,215,0,0.15)" : "var(--tint)",
                    border: `1px solid ${myBoardScope === key ? "rgba(255,215,0,0.4)" : "var(--tint)"}`,
                    color: myBoardScope === key ? "var(--gold)" : "var(--text3)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    fontFamily: "var(--font-barlow, sans-serif)",
                  }}
                >
                  {label}
                </button>
              ))}
              <span className="text-[11px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
                {myBoard.length} players · drag to reorder
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SharePicture
                choices={boardPictures}
                message={boardMessage}
                className="flex items-center gap-1.5 rounded px-4 py-1.5 text-[15px] font-bold leading-tight"
                style={{ background: "var(--accent)", color: "var(--bg)" }}
              />
              <button
                onClick={resetMyBoard}
                className="text-[11px] px-2.5 py-1.5 rounded transition"
                style={{ background: "var(--tint)", border: "1px solid var(--border)", color: "var(--text3)", letterSpacing: "0.06em", textTransform: "uppercase" }}
              >
                Reset
              </button>
              {/* Import CSV */}
              <button
                onClick={() => importRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition"
                style={{
                  background: "rgba(255,215,0,0.08)",
                  border: "1px solid rgba(255,215,0,0.3)",
                  color: "var(--gold)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.08em",
                }}
              >
                <UploadIcon />
                Import CSV
              </button>
              {/* Export CSV */}
              <button
                onClick={exportCSV}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition"
                style={{
                  background: "rgba(0,229,255,0.1)",
                  border: "1px solid rgba(0,229,255,0.3)",
                  color: "var(--accent)",
                  fontFamily: "var(--font-barlow, sans-serif)",
                  letterSpacing: "0.08em",
                }}
              >
                <DownloadIcon />
                Export CSV
              </button>
              <button
                onClick={exitMyBoard}
                className="text-[11px] px-2.5 py-1.5 rounded transition"
                style={{ background: "var(--tint)", border: "1px solid var(--border)", color: "var(--text3)", letterSpacing: "0.06em", textTransform: "uppercase" }}
              >
                Exit
              </button>
            </div>
          </div>
          </div>
        )}

        {/* Import status banner */}
        {importStatus && (
          <div
            role="status"
            className="px-4 md:px-6 py-2 md:py-1.5 flex items-center justify-between text-base md:text-[11px]"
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
              {importStatus.text}
            </span>
            <button
              onClick={() => setImportStatus(null)}
              aria-label="Dismiss message"
              className="ml-4 p-1 opacity-70 hover:opacity-100 transition-opacity"
            >
              <CloseIcon />
            </button>
          </div>
        )}

        {/* ── TAB CONTENT ────────────────────────────────────── */}
        <div className="flex-1 md:overflow-hidden">

          {/* MY BOARD DRAG LIST */}
          {myBoardMode && (
            <div className="md:hidden">
              {myBoard.map((p, i) => (
                <PhoneMyBoardRow
                  key={p.id}
                  prospect={p}
                  place={i + 1}
                  last={myBoard.length}
                  onMove={(place) => moveTo(i, place)}
                  onOpen={() => { setSelectedProspect(p); setShowMobilePanel(true); }}
                />
              ))}
            </div>
          )}
          {myBoardMode && (
            <div className="hidden md:block h-full overflow-y-auto">
              {/* Column headers */}
              <div
                className="sticky top-0 z-10 flex items-center gap-3 px-4 py-2 border-b text-[11px] uppercase tracking-widest select-none"
                style={{ background: "var(--bg2)", borderColor: "var(--border)", color: "var(--text3)" }}
              >
                <span className="w-6" />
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
                    className="flex items-center gap-3 px-4 py-2.5 border-b transition cursor-grab active:cursor-grabbing select-none"
                    style={{
                      borderColor: "var(--border)",
                      background: selectedProspect?.id === p.id ? "rgba(0,229,255,0.06)" : i % 2 === 0 ? "var(--bg2)" : "var(--bg)",
                    }}
                  >
                    {/* Drag handle */}
                    <span className="w-6 flex justify-center opacity-30 hover:opacity-70 transition-opacity" style={{ color: "var(--text3)" }}><GripIcon /></span>

                    {/* Custom rank */}
                    <span className="w-8 text-center text-xs font-bold" style={{ color: "var(--gold)", fontFamily: "var(--font-space-mono, monospace)" }}>
                      {i + 1}
                    </span>

                    {/* Position badge */}
                    <span
                      className="w-10 text-center text-[11px] font-bold px-1 py-0.5 rounded"
                      style={{ color, background: bg, border: `1px solid ${alpha(color, 19)}`, fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.04em" }}
                    >
                      {p.position}
                    </span>

                    {/* Photo, where there is room for it */}
                    <div className="hidden sm:block"><Headshot prospect={p} size={32} /></div>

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
                          className="text-[11px] font-bold"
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
                        aria-label={`Move ${p.name} up`}
                        className="w-6 h-6 rounded flex items-center justify-center transition"
                        style={{ background: "var(--tint)", border: "1px solid var(--border)", color: i === 0 ? "var(--text3)" : "var(--text2)", opacity: i === 0 ? 0.3 : 1 }}
                      >
                        <ChevronUpIcon size={10} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); moveDown(i); }}
                        disabled={i === myBoard.length - 1}
                        aria-label={`Move ${p.name} down`}
                        className="w-6 h-6 rounded flex items-center justify-center transition"
                        style={{ background: "var(--tint)", border: "1px solid var(--border)", color: i === myBoard.length - 1 ? "var(--text3)" : "var(--text2)", opacity: i === myBoard.length - 1 ? 0.3 : 1 }}
                      >
                        <ChevronDownIcon size={10} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Footer hint */}
              <div className="px-4 py-4 text-center text-[11px]" style={{ color: "var(--text3)" }}>
                Drag rows to reorder, or use the arrows. Changes save in this browser.
              </div>
            </div>
          )}

          {/* BIG BOARD TABLE */}
          {!myBoardMode && (
            <ProspectTable
              prospects={filtered}
              selectedId={selectedProspect?.id}
              onSelect={(p) => { setSelectedProspect(p); setShowMobilePanel(true); }}
              sortField={sortField}
              onSort={handleSort}
            />
          )}

        </div>

        {/* ── BOTTOM ANALYTICS STRIP ─────────────────────────── */}
        <div className="px-6 py-2 border-t hidden md:flex items-center gap-8 flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
          {[
            { label: "Prospects", value: String(SEED_PROSPECTS.length), color: "var(--accent)" },
            { label: "Consensus #1", value: SEED_PROSPECTS[0]?.name.split(" ").slice(-1)[0] || "—", color: "var(--accent3)" },
            ...(days === null ? [] : [{ label: "Days Until Draft", value: `${days}d`, color: "var(--text2)" }]),
          ].map(({ label, value, color }) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>{label}:</span>
              <span className="text-[11px] font-bold" style={{ color, fontFamily: "var(--font-space-mono, monospace)" }}>{value}</span>
            </div>
          ))}
          {myBoardMode && myBoard.length > 0 && (
            <div className="ml-auto flex items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider" style={{ color: "var(--text3)" }}>My Board:</span>
              <span className="text-[11px] font-bold" style={{ color: "var(--gold)", fontFamily: "var(--font-space-mono, monospace)" }}>
                {myBoard.length} players · #1 {myBoard[0]?.name.split(" ").slice(-1)[0]}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── RIGHT PANEL (desktop) ──────────────────────────────── */}
      <aside className="hidden md:flex w-[300px] flex-shrink-0 border-l flex-col overflow-hidden" style={{ background: "var(--bg2)", borderColor: "var(--border)" }}>
        <div className="px-4 py-3 border-b flex items-center justify-between flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
          <span className="text-[11px] uppercase tracking-widest font-semibold" style={{ color: "var(--accent)", letterSpacing: "0.15em" }}>
            Prospect Details
          </span>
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
            role="dialog"
            aria-modal="true"
            aria-label="Prospect details"
            className="absolute bottom-0 left-0 right-0 rounded-t-2xl overflow-hidden flex flex-col"
            style={{ maxHeight: "82vh", background: "var(--bg2)", border: "1px solid var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sheet header */}
            <div
              className="flex items-center justify-between px-4 py-3 flex-shrink-0 border-b"
              style={{ background: "var(--bg)", borderColor: "var(--border)" }}
            >
              <span className="text-[11px] uppercase tracking-widest font-semibold" style={{ color: "var(--accent)", letterSpacing: "0.15em" }}>
                Prospect Details
              </span>
              <button
                onClick={() => setShowMobilePanel(false)}
                className="flex items-center justify-center w-9 h-9 rounded-full text-base leading-none"
                aria-label="Close"
                style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text2)" }}
              >
                <CloseIcon />
              </button>
            </div>
            {/* Sheet content */}
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <RightPanel prospect={selectedProspect} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
