"use client";

import { useState } from "react";
import { TeamLogo } from "@/components/ui/Logos";
import { CloseIcon } from "@/components/ui/icons";
import { DRAFT_YEAR } from "@/lib/site";
import { AFC_DIVS, NEEDS_UPDATED, NFC_DIVS, TEAMS, type Team } from "@/lib/teams";
import { alpha, formatDay, getPositionColor } from "@/lib/utils";

const TIERS = {
  1: { label: "Critical", color: "var(--accent2)" },
  2: { label: "High", color: "var(--gold)" },
} as const;

const DIVISIONS = { AFC: AFC_DIVS.map((d) => d.div), NFC: NFC_DIVS.map((d) => d.div) };

function needsOf(team: Team): { pos: string; tier: keyof typeof TIERS }[] {
  return [
    ...team.critical.map((pos) => ({ pos, tier: 1 as const })),
    ...team.high.map((pos) => ({ pos, tier: 2 as const })),
  ];
}

export default function TeamsPage() {
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [confFilter, setConfFilter] = useState<"ALL" | "AFC" | "NFC">("ALL");
  const [divFilter, setDivFilter] = useState<string | null>(null);

  const selected = TEAMS.find((t) => t.abbr === selectedTeam);

  const visibleTeams = TEAMS.filter((t) => {
    if (confFilter === "ALL") return true;
    if (divFilter) return t.division === divFilter;
    return t.division.startsWith(confFilter);
  });

  const handleConfFilter = (c: "ALL" | "AFC" | "NFC") => {
    setConfFilter(c);
    setDivFilter(null);
  };

  return (
    <div className="min-h-screen" style={{ fontFamily: "var(--font-barlow, sans-serif)" }}>
      {/* Header */}
      <div
        className="px-4 md:px-8 py-5 border-b"
        style={{
          borderColor: "var(--border)",
        }}
      >
        <h1 className="text-2xl md:text-3xl font-black" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>
          {DRAFT_YEAR} Team <span style={{ color: "var(--gold)" }}>Needs</span>
        </h1>
        <p className="text-sm mt-1.5" style={{ color: "var(--text2)" }}>
          Combined from six published lists, updated {formatDay(NEEDS_UPDATED)}
        </p>
      </div>

      {/* Filter bar */}
      <div className="px-4 md:px-6 py-3 border-b flex items-center gap-2 overflow-x-auto" style={{ borderColor: "var(--border)", background: "var(--bg2)", scrollbarWidth: "none" }}>
        {/* Conference pills */}
        {(["ALL", "AFC", "NFC"] as const).map((c) => {
          const active = confFilter === c && !divFilter;
          const isAFC = c === "AFC";
          const isNFC = c === "NFC";
          return (
            <button
              key={c}
              onClick={() => handleConfFilter(c)}
              className="px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition flex-shrink-0"
              style={{
                background: active
                  ? isAFC ? "rgba(220,40,40,0.15)" : isNFC ? "rgba(30,60,200,0.15)" : "rgba(0,229,255,0.12)"
                  : "var(--panel)",
                border: `1px solid ${active
                  ? isAFC ? "rgba(220,40,40,0.4)" : isNFC ? "rgba(30,60,200,0.4)" : "rgba(0,229,255,0.35)"
                  : "var(--border)"}`,
                color: active
                  ? isAFC ? "#e05050" : isNFC ? "#6080e0" : "var(--accent)"
                  : "var(--text3)",
                letterSpacing: "0.1em",
              }}
            >
              {c}
            </button>
          );
        })}

        {/* Divider */}
        {confFilter !== "ALL" && (
          <>
            <div className="w-px h-4 mx-1" style={{ background: "var(--border2)" }} />
            {DIVISIONS[confFilter].map((div) => {
              const active = divFilter === div;
              const isAFC = confFilter === "AFC";
              return (
                <button
                  key={div}
                  onClick={() => setDivFilter(active ? null : div)}
                  className="px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition"
                  style={{
                    background: active
                      ? isAFC ? "rgba(220,40,40,0.1)" : "rgba(30,60,200,0.1)"
                      : "var(--panel)",
                    border: `1px solid ${active
                      ? isAFC ? "rgba(220,40,40,0.3)" : "rgba(30,60,200,0.3)"
                      : "var(--border)"}`,
                    color: active
                      ? isAFC ? "#e05050" : "#6080e0"
                      : "var(--text3)",
                    letterSpacing: "0.08em",
                  }}
                >
                  {div.split(" ")[1]}
                </button>
              );
            })}
          </>
        )}

        <span className="ml-auto text-[11px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
          {visibleTeams.length} team{visibleTeams.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="flex flex-col md:flex-row" style={{ minHeight: "calc(100vh - 180px)" }}>

        {/* Mobile: selected team panel (shown above grid) */}
        {selected && (
          <div
            className="md:hidden border-b px-4 py-4"
            style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
          >
            <div className="flex items-center gap-3 mb-3">
              <TeamLogo abbr={selected.abbr} size={40} />
              <div>
                <div className="font-black text-lg" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--accent)" }}>{selected.abbr}</div>
                <div className="text-xs" style={{ color: "var(--text2)" }}>{selected.name}</div>
                <div className="text-[11px]" style={{ color: "var(--text3)" }}>{selected.division}</div>
              </div>
              <button
                onClick={() => setSelectedTeam(null)}
                aria-label="Close"
                className="ml-auto p-2.5 rounded"
                style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text3)" }}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {needsOf(selected).map(({ pos, tier }) => {
                const posC = getPositionColor(pos);
                const { label: tierLabel, color: tierColor } = TIERS[tier];
                return (
                  <div key={pos} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded" style={{ background: posC.bg, border: `1px solid ${alpha(posC.color, 15)}` }}>
                    <span className="text-xs font-bold" style={{ color: posC.color, fontFamily: "var(--font-orbitron, monospace)" }}>{pos}</span>
                    <span className="text-[11px]" style={{ color: tierColor }}>{tierLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Team grid */}
        <div className="flex-1 p-3 md:p-6 overflow-y-auto">
          <div
            className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4"
          >
            {visibleTeams.map((team) => {
              const isSelected = selectedTeam === team.abbr;
              const isDivView = !!divFilter;
              const isConfView = confFilter !== "ALL" && !divFilter;
              const logoSize = isDivView ? 60 : isConfView ? 40 : 28;
              const abbrSize = isDivView ? "20px" : isConfView ? "15px" : "13px";
              const badgePad = isDivView ? "4px 8px" : isConfView ? "3px 7px" : "2px 6px";

              return (
                <button
                  key={team.abbr}
                  onClick={() => setSelectedTeam(isSelected ? null : team.abbr)}
                  aria-pressed={isSelected}
                  className="team-card rounded-xl text-left transition flex flex-col"
                  style={{
                    background: isSelected ? "rgba(0,229,255,0.08)" : "var(--panel)",
                    border: `1px solid ${isSelected ? "rgba(0,229,255,0.3)" : "var(--border)"}`,
                    padding: isDivView ? "24px" : isConfView ? "18px" : "14px",
                  }}
                >
                  {/* Header: logo + name block + conf */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-shrink-0">
                      <TeamLogo abbr={team.abbr} size={logoSize} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div
                        className="font-black leading-tight"
                        style={{
                          color: isSelected ? "var(--accent)" : "var(--text)",
                          fontFamily: "var(--font-orbitron, monospace)",
                          fontSize: abbrSize,
                        }}
                      >
                        {team.abbr}
                      </div>
                      {(isDivView || isConfView) && (
                        <div
                          className="truncate mt-0.5"
                          style={{ color: "var(--text3)", fontSize: 12 }}
                        >
                          {team.name}
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] uppercase flex-shrink-0" style={{ color: "var(--text3)" }}>
                      {isDivView ? team.division.split(" ")[1] : team.division}
                    </span>
                  </div>

                  {/* Team name for compact view */}
                  {!isDivView && !isConfView && (
                    <div className="text-[11px] mb-2.5" style={{ color: "var(--text3)" }}>
                      {team.name}
                    </div>
                  )}

                  {/* Need badges */}
                  <div className="flex flex-wrap content-start items-start gap-1.5 flex-1">
                    {needsOf(team).map(({ pos, tier }) => {
                      const posC = getPositionColor(pos);
                      return (
                        <span
                          key={pos}
                          className="rounded font-medium"
                          style={{
                            color: tier === 1 ? posC.color : "var(--text2)",
                            background: tier === 1 ? posC.bg : "transparent",
                            border: `1px solid ${tier === 1 ? alpha(posC.color, 21) : "var(--border)"}`,
                            fontFamily: "var(--font-orbitron, monospace)",
                            fontSize: 11,
                            padding: badgePad,
                            letterSpacing: "0.05em",
                          }}
                        >
                          {pos}
                        </span>
                      );
                    })}
                  </div>

                  {/* Hashtag */}
                  <div className="flex justify-end mt-2.5">
                    <span
                      style={{
                        color: "var(--text3)",
                        fontFamily: "var(--font-barlow, sans-serif)",
                        letterSpacing: "0.02em",
                        fontSize: isDivView ? "15px" : "12px",
                        fontWeight: 600,
                      }}
                    >
                      {team.hashtag}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected team panel — desktop sidebar only */}
        {selected && (
          <div
            className="hidden md:flex w-72 border-l flex-col"
            style={{ borderColor: "var(--border)", background: "var(--bg2)" }}
          >
            <div
              className="px-5 py-4 border-b"
              style={{ borderColor: "var(--border)", background: "var(--bg)" }}
            >
              <div className="text-2xl font-bold mb-0.5" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--accent)" }}>
                {selected.abbr}
              </div>
              <div className="text-sm" style={{ color: "var(--text2)" }}>
                {selected.name}
              </div>
              <div className="text-xs mt-0.5" style={{ color: "var(--text3)" }}>
                {selected.division}
              </div>
            </div>

            <div className="p-5 flex-1">
              <div className="text-[11px] uppercase tracking-widest mb-3" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>
                Positional Needs
              </div>
              <div className="space-y-3">
                {needsOf(selected).map(({ pos, tier }) => {
                  const posC = getPositionColor(pos);
                  const { label: tierLabel, color: tierColor } = TIERS[tier];
                  return (
                    <div
                      key={pos}
                      className="flex items-center justify-between p-3 rounded"
                      style={{ background: posC.bg, border: `1px solid ${alpha(posC.color, 13)}` }}
                    >
                      <span
                        className="font-bold text-sm"
                        style={{ color: posC.color, fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.08em" }}
                      >
                        {pos}
                      </span>
                      <span
                        className="text-[11px] px-2 py-0.5 rounded"
                        style={{
                          color: tierColor,
                          background: alpha(tierColor, 10),
                          fontFamily: "var(--font-barlow, sans-serif)",
                          letterSpacing: "0.05em",
                        }}
                      >
                        {tierLabel}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
                <div className="text-[11px] uppercase tracking-widest mb-2" style={{ color: "var(--text3)" }}>
                  Legend
                </div>
                {Object.values(TIERS).map(({ label, color }) => (
                  <div key={label} className="flex items-center gap-2 mb-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                    <span className="text-xs" style={{ color: "var(--text2)" }}>{label} Need</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
