"use client";

import { FilterState, Position, POSITIONS, ROUNDS, RoundProjection } from "@/types";
interface SidebarFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  totalCount: number;
  filteredCount: number;
}

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <div
    className="text-[9px] uppercase tracking-widest mb-2 pt-3"
    style={{ color: "var(--text3)", letterSpacing: "0.12em" }}
  >
    {children}
  </div>
);

const FilterPill = ({
  label,
  active,
  color,
  onClick,
}: {
  label: string;
  active: boolean;
  color?: string;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className="text-[10px] px-2 py-1 rounded transition-all duration-150 font-medium"
    style={{
      background: active
        ? color
          ? `${color}20`
          : "rgba(0,229,255,0.12)"
        : "rgba(255,255,255,0.04)",
      border: active
        ? `1px solid ${color || "var(--accent)"}60`
        : "1px solid rgba(255,255,255,0.06)",
      color: active ? color || "var(--accent)" : "var(--text3)",
      fontFamily: "var(--font-barlow, sans-serif)",
      letterSpacing: "0.05em",
      textTransform: "uppercase",
    }}
  >
    {label}
  </button>
);

export default function SidebarFilters({
  filters,
  onChange,
  totalCount,
  filteredCount,
}: SidebarFiltersProps) {
  const togglePosition = (pos: Position) => {
    const next = filters.positions.includes(pos)
      ? filters.positions.filter((p) => p !== pos)
      : [...filters.positions, pos];
    onChange({ ...filters, positions: next });
  };

  const toggleRound = (round: RoundProjection) => {
    const next = filters.rounds.includes(round)
      ? filters.rounds.filter((r) => r !== round)
      : [...filters.rounds, round];
    onChange({ ...filters, rounds: next });
  };

  const toggleConference = (conf: string) => {
    const next = filters.conferences.includes(conf)
      ? filters.conferences.filter((c) => c !== conf)
      : [...filters.conferences, conf];
    onChange({ ...filters, conferences: next });
  };

  const clearAll = () => {
    onChange({
      ...filters,
      positions: [],
      rounds: [],
      conferences: [],
      gradeMin: 0,
      gradeMax: 100,
    });
  };

  return (
    <div
      className="flex flex-col h-full overflow-y-auto p-4"
      style={{ scrollbarWidth: "thin" }}
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <span
          className="text-[10px] uppercase tracking-widest font-semibold"
          style={{ color: "var(--accent)", letterSpacing: "0.15em" }}
        >
          Filters
        </span>
        <div className="flex items-center gap-2">
          <span
            className="text-[10px]"
            style={{
              color: "var(--text3)",
              fontFamily: "var(--font-space-mono, monospace)",
            }}
          >
            {filteredCount}/{totalCount}
          </span>
          <button
            onClick={clearAll}
            className="text-[9px] uppercase tracking-wider hover:opacity-80 transition-opacity"
            style={{ color: "var(--text3)", letterSpacing: "0.08em" }}
          >
            Clear
          </button>
        </div>
      </div>

      {/* Position filter */}
      <SectionTitle>Position</SectionTitle>
      <div className="flex flex-wrap gap-1.5 mb-2">
        <FilterPill
          label="ALL"
          active={filters.positions.length === 0}
          onClick={clearAll}
        />
        {POSITIONS.map((pos) => (
          <FilterPill
            key={pos}
            label={pos}
            active={filters.positions.includes(pos)}
            onClick={() => togglePosition(pos)}
          />
        ))}
      </div>

      {/* Round filter */}
      <SectionTitle>Round Projection</SectionTitle>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {ROUNDS.map((round) => (
          <FilterPill
            key={round}
            label={round}
            active={filters.rounds.includes(round)}
            onClick={() => toggleRound(round)}
          />
        ))}
      </div>

      {/* Conference filter */}
      <SectionTitle>Conference</SectionTitle>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {["SEC", "Big Ten", "ACC", "Big 12"].map((conf) => (
          <FilterPill
            key={conf}
            label={conf}
            active={filters.conferences.includes(conf)}
            onClick={() => toggleConference(conf)}
          />
        ))}
        {["American", "Ind"].map((conf) => (
          <FilterPill
            key={conf}
            label={conf}
            active={filters.conferences.includes(conf)}
            onClick={() => toggleConference(conf)}
          />
        ))}
      </div>

      {/* Grade range */}
      <SectionTitle>Composite Grade</SectionTitle>
      <div className="space-y-2 mb-3">
        <div className="flex justify-between text-[10px]" style={{ color: "var(--text3)" }}>
          <span style={{ fontFamily: "var(--font-space-mono, monospace)" }}>
            Min: {filters.gradeMin}
          </span>
          <span style={{ fontFamily: "var(--font-space-mono, monospace)" }}>
            Max: {filters.gradeMax}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={filters.gradeMin}
          onChange={(e) => onChange({ ...filters, gradeMin: Number(e.target.value) })}
          className="w-full h-1 rounded-full appearance-none cursor-pointer"
          style={{ accentColor: "var(--accent)" }}
        />
        <input
          type="range"
          min={0}
          max={100}
          value={filters.gradeMax}
          onChange={(e) => onChange({ ...filters, gradeMax: Number(e.target.value) })}
          className="w-full h-1 rounded-full appearance-none cursor-pointer"
          style={{ accentColor: "var(--accent)" }}
        />
      </div>

      {/* Class year */}
      <SectionTitle>Class Year</SectionTitle>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {["", "Fr", "So", "Jr", "Sr"].map((yr) => (
          <FilterPill
            key={yr || "ALL"}
            label={yr || "ALL"}
            active={filters.classYear === yr}
            onClick={() => onChange({ ...filters, classYear: yr })}
          />
        ))}
      </div>

      {/* Divider */}
      <div className="my-2 border-t" style={{ borderColor: "var(--border)" }} />

      {/* Stats summary */}
      <div className="space-y-1.5">
        <div className="text-[9px] uppercase tracking-widest" style={{ color: "var(--text3)" }}>
          Quick Stats
        </div>
        <div className="flex justify-between text-[10px]" style={{ color: "var(--text2)" }}>
          <span>Showing</span>
          <span
            style={{
              color: "var(--accent)",
              fontFamily: "var(--font-space-mono, monospace)",
            }}
          >
            {filteredCount} prospects
          </span>
        </div>
        <div className="flex justify-between text-[10px]" style={{ color: "var(--text2)" }}>
          <span>Draft Year</span>
          <span
            style={{
              color: "var(--gold)",
              fontFamily: "var(--font-space-mono, monospace)",
            }}
          >
            2026
          </span>
        </div>
      </div>
    </div>
  );
}
