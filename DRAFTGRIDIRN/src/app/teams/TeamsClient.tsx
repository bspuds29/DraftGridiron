"use client";

import { useState } from "react";

const TEAMS_DATA = [
  { abbr: "ARI", name: "Arizona Cardinals",    conf: "NFC West",  hashtag: "#BirdGang",        needs: [{ pos: "OT", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "QB", tier: 1 }, { pos: "LB", tier: 1 }, { pos: "DL", tier: 2 }, { pos: "RB", tier: 2 }, { pos: "CB", tier: 2 }] },
  { abbr: "ATL", name: "Atlanta Falcons",      conf: "NFC South", hashtag: "#RiseUp",          needs: [{ pos: "WR", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "OT", tier: 2 }, { pos: "LB", tier: 2 }, { pos: "IOL", tier: 2 }] },
  { abbr: "BAL", name: "Baltimore Ravens",     conf: "AFC North", hashtag: "#RavensFlock",     needs: [{ pos: "IOL", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "TE", tier: 1 }, { pos: "CB", tier: 2 }, { pos: "EDGE", tier: 2 }, { pos: "DL", tier: 2 }] },
  { abbr: "BUF", name: "Buffalo Bills",        conf: "AFC East",  hashtag: "#BillsMafia",      needs: [{ pos: "EDGE", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "LB", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "S", tier: 2 }, { pos: "CB", tier: 2 }, { pos: "IOL", tier: 2 }] },
  { abbr: "CAR", name: "Carolina Panthers",    conf: "NFC South", hashtag: "#KeepPounding",    needs: [{ pos: "TE", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "DL", tier: 2 }, { pos: "S", tier: 2 }, { pos: "IOL", tier: 2 }] },
  { abbr: "CHI", name: "Chicago Bears",        conf: "NFC North", hashtag: "#DaBears",         needs: [{ pos: "DL", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "S", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "IOL", tier: 2 }, { pos: "LB", tier: 2 }, { pos: "OT", tier: 2 }] },
  { abbr: "CIN", name: "Cincinnati Bengals",   conf: "AFC North", hashtag: "#RuleTheJungle",   needs: [{ pos: "S", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "LB", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "DL", tier: 2 }, { pos: "OT", tier: 2 }, { pos: "IOL", tier: 2 }] },
  { abbr: "CLE", name: "Cleveland Browns",     conf: "AFC North", hashtag: "#DawgPound",       needs: [{ pos: "OT", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "QB", tier: 2 }, { pos: "TE", tier: 2 }, { pos: "IOL", tier: 2 }] },
  { abbr: "DAL", name: "Dallas Cowboys",       conf: "NFC East",  hashtag: "#DallasCowboys",   needs: [{ pos: "CB", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "LB", tier: 1 }, { pos: "S", tier: 1 }, { pos: "WR", tier: 2 }, { pos: "OT", tier: 2 }, { pos: "DL", tier: 2 }] },
  { abbr: "DEN", name: "Denver Broncos",       conf: "AFC West",  hashtag: "#BroncosCountry",  needs: [{ pos: "TE", tier: 1 }, { pos: "LB", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "RB", tier: 2 }, { pos: "WR", tier: 2 }, { pos: "CB", tier: 2 }] },
  { abbr: "DET", name: "Detroit Lions",        conf: "NFC North", hashtag: "#OnePride",        needs: [{ pos: "OT", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "LB", tier: 2 }, { pos: "IOL", tier: 2 }, { pos: "S", tier: 2 }] },
  { abbr: "GB",  name: "Green Bay Packers",    conf: "NFC North", hashtag: "#GoPackGo",        needs: [{ pos: "CB", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "LB", tier: 2 }, { pos: "IOL", tier: 2 }, { pos: "WR", tier: 2 }] },
  { abbr: "HOU", name: "Houston Texans",       conf: "AFC South", hashtag: "#HtownMade",       needs: [{ pos: "DL", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "IOL", tier: 1 }, { pos: "LB", tier: 1 }, { pos: "RB", tier: 2 }, { pos: "CB", tier: 2 }, { pos: "EDGE", tier: 2 }] },
  { abbr: "IND", name: "Indianapolis Colts",   conf: "AFC South", hashtag: "#ForTheShoe",      needs: [{ pos: "LB", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "S", tier: 2 }, { pos: "OT", tier: 2 }, { pos: "CB", tier: 2 }] },
  { abbr: "JAX", name: "Jacksonville Jaguars", conf: "AFC South", hashtag: "#DUUUVAL",         needs: [{ pos: "LB", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "RB", tier: 1 }, { pos: "S", tier: 1 }, { pos: "CB", tier: 2 }, { pos: "WR", tier: 2 }, { pos: "EDGE", tier: 2 }] },
  { abbr: "KC",  name: "Kansas City Chiefs",   conf: "AFC West",  hashtag: "#ChiefsKingdom",   needs: [{ pos: "CB", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "TE", tier: 2 }, { pos: "S", tier: 2 }, { pos: "DL", tier: 2 }] },
  { abbr: "LAC", name: "Los Angeles Chargers", conf: "AFC West",  hashtag: "#BoltUp",          needs: [{ pos: "EDGE", tier: 1 }, { pos: "IOL", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "S", tier: 2 }, { pos: "CB", tier: 2 }, { pos: "WR", tier: 2 }] },
  { abbr: "LAR", name: "Los Angeles Rams",     conf: "NFC West",  hashtag: "#RamsHouse",       needs: [{ pos: "WR", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "TE", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "LB", tier: 2 }, { pos: "EDGE", tier: 2 }, { pos: "S", tier: 2 }] },
  { abbr: "LV",  name: "Las Vegas Raiders",    conf: "AFC West",  hashtag: "#RaiderNation",    needs: [{ pos: "QB", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "CB", tier: 2 }, { pos: "EDGE", tier: 2 }, { pos: "S", tier: 2 }] },
  { abbr: "MIA", name: "Miami Dolphins",       conf: "AFC East",  hashtag: "#GoFins",          needs: [{ pos: "CB", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "S", tier: 2 }, { pos: "TE", tier: 2 }, { pos: "IOL", tier: 2 }] },
  { abbr: "MIN", name: "Minnesota Vikings",    conf: "NFC North", hashtag: "#Skol",            needs: [{ pos: "S", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "RB", tier: 1 }, { pos: "WR", tier: 2 }, { pos: "IOL", tier: 2 }, { pos: "EDGE", tier: 2 }] },
  { abbr: "NE",  name: "New England Patriots", conf: "AFC East",  hashtag: "#NEPats",          needs: [{ pos: "EDGE", tier: 1 }, { pos: "OT", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "DL", tier: 1 }, { pos: "LB", tier: 2 }, { pos: "TE", tier: 2 }, { pos: "S", tier: 2 }] },
  { abbr: "NO",  name: "New Orleans Saints",   conf: "NFC South", hashtag: "#Saints",          needs: [{ pos: "WR", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "S", tier: 1 }, { pos: "DL", tier: 2 }, { pos: "LB", tier: 2 }, { pos: "TE", tier: 2 }] },
  { abbr: "NYG", name: "New York Giants",      conf: "NFC East",  hashtag: "#Giants100",       needs: [{ pos: "LB", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "S", tier: 1 }, { pos: "RB", tier: 1 }, { pos: "CB", tier: 2 }, { pos: "IOL", tier: 2 }, { pos: "DL", tier: 2 }] },
  { abbr: "NYJ", name: "New York Jets",        conf: "AFC East",  hashtag: "#JetUp",           needs: [{ pos: "LB", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "QB", tier: 2 }, { pos: "DL", tier: 2 }, { pos: "IOL", tier: 2 }] },
  { abbr: "PHI", name: "Philadelphia Eagles",  conf: "NFC East",  hashtag: "#FlyEaglesFly",    needs: [{ pos: "OT", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "TE", tier: 1 }, { pos: "S", tier: 2 }, { pos: "IOL", tier: 2 }, { pos: "CB", tier: 2 }] },
  { abbr: "PIT", name: "Pittsburgh Steelers",  conf: "AFC North", hashtag: "#HereWeGo",        needs: [{ pos: "OT", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "IOL", tier: 1 }, { pos: "QB", tier: 1 }, { pos: "CB", tier: 2 }, { pos: "S", tier: 2 }, { pos: "DL", tier: 2 }] },
  { abbr: "SEA", name: "Seattle Seahawks",     conf: "NFC West",  hashtag: "#Seahawks",        needs: [{ pos: "CB", tier: 1 }, { pos: "RB", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "IOL", tier: 1 }, { pos: "WR", tier: 2 }, { pos: "S", tier: 2 }, { pos: "DL", tier: 2 }] },
  { abbr: "SF",  name: "San Francisco 49ers",  conf: "NFC West",  hashtag: "#FTTB",            needs: [{ pos: "OT", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "TE", tier: 1 }, { pos: "CB", tier: 2 }, { pos: "S", tier: 2 }, { pos: "IOL", tier: 2 }] },
  { abbr: "TB",  name: "Tampa Bay Buccaneers", conf: "NFC South", hashtag: "#WeAreTheKrewe",   needs: [{ pos: "EDGE", tier: 1 }, { pos: "LB", tier: 1 }, { pos: "TE", tier: 1 }, { pos: "CB", tier: 1 }, { pos: "IOL", tier: 2 }, { pos: "WR", tier: 2 }, { pos: "DL", tier: 2 }] },
  { abbr: "TEN", name: "Tennessee Titans",     conf: "AFC South", hashtag: "#TitanUp",         needs: [{ pos: "RB", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "LB", tier: 1 }, { pos: "WR", tier: 1 }, { pos: "IOL", tier: 2 }, { pos: "OT", tier: 2 }, { pos: "CB", tier: 2 }] },
  { abbr: "WAS", name: "Washington Commanders",conf: "NFC East",  hashtag: "#RaiseHail",       needs: [{ pos: "WR", tier: 1 }, { pos: "RB", tier: 1 }, { pos: "S", tier: 1 }, { pos: "EDGE", tier: 1 }, { pos: "LB", tier: 2 }, { pos: "CB", tier: 2 }, { pos: "IOL", tier: 2 }] },
];

const POS_COLORS: Record<string, { color: string; bg: string }> = {
  QB: { color: "#ff6b35", bg: "rgba(255,107,53,0.15)" },
  WR: { color: "#00e5ff", bg: "rgba(0,229,255,0.1)" },
  TE: { color: "#ffd700", bg: "rgba(255,215,0,0.1)" },
  OT: { color: "#a855f7", bg: "rgba(168,85,247,0.1)" },
  IOL: { color: "#a855f7", bg: "rgba(168,85,247,0.1)" },
  EDGE: { color: "#ff3d57", bg: "rgba(255,61,87,0.1)" },
  DL: { color: "#ff8c00", bg: "rgba(255,140,0,0.1)" },
  LB: { color: "#ffa500", bg: "rgba(255,165,0,0.1)" },
  CB: { color: "#7fff00", bg: "rgba(127,255,0,0.1)" },
  S: { color: "#00c882", bg: "rgba(0,200,130,0.1)" },
  RB: { color: "#ff69b4", bg: "rgba(255,105,180,0.1)" },
};

const TIER_COLORS = {
  1: "var(--accent2)",
  2: "var(--gold)",
  3: "var(--text3)",
};

const DIVISIONS: Record<string, string[]> = {
  AFC: ["AFC East", "AFC North", "AFC South", "AFC West"],
  NFC: ["NFC East", "NFC North", "NFC South", "NFC West"],
};

/* eslint-disable @next/next/no-img-element */
function TeamLogo({ abbr, size = 48 }: { abbr: string; size?: number }) {
  return (
    <img
      src={`https://a.espncdn.com/i/teamlogos/nfl/500/${abbr.toLowerCase()}.png`}
      alt={abbr}
      width={size}
      height={size}
      style={{ objectFit: "contain" }}
      onError={(e) => { (e.target as HTMLImageElement).style.opacity = "0.2"; }}
    />
  );
}

export default function TeamsPage() {
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [confFilter, setConfFilter] = useState<"ALL" | "AFC" | "NFC">("ALL");
  const [divFilter, setDivFilter] = useState<string | null>(null);

  const selected = TEAMS_DATA.find((t) => t.abbr === selectedTeam);

  const visibleTeams = TEAMS_DATA.filter((t) => {
    if (confFilter === "ALL") return true;
    if (divFilter) return t.conf === divFilter;
    return t.conf.startsWith(confFilter);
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
          background: "linear-gradient(180deg, rgba(255,215,0,0.04) 0%, transparent 100%)",
        }}
      >
        <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: "var(--gold)", letterSpacing: "0.15em" }}>
          2026 NFL Draft
        </div>
        <h1 className="text-2xl md:text-3xl font-black" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}>
          Team <span style={{ color: "var(--gold)" }}>Needs</span> Matrix
        </h1>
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
              className="px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all flex-shrink-0"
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
                  className="px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all"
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

        <span className="ml-auto text-[10px]" style={{ color: "var(--text3)", fontFamily: "var(--font-space-mono, monospace)" }}>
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
                <div className="text-[10px]" style={{ color: "var(--text3)" }}>{selected.conf}</div>
              </div>
              <button
                onClick={() => setSelectedTeam(null)}
                className="ml-auto text-xs px-2 py-1 rounded"
                style={{ background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text3)" }}
              >
                ✕
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {selected.needs.map(({ pos, tier }) => {
                const posC = POS_COLORS[pos] || { color: "#8fa3bf", bg: "rgba(143,163,191,0.1)" };
                const tierLabel = tier === 1 ? "Critical" : tier === 2 ? "High" : "Moderate";
                const tierColor = TIER_COLORS[tier as keyof typeof TIER_COLORS];
                return (
                  <div key={pos} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded" style={{ background: posC.bg, border: `1px solid ${posC.color}25` }}>
                    <span className="text-xs font-bold" style={{ color: posC.color, fontFamily: "var(--font-orbitron, monospace)" }}>{pos}</span>
                    <span className="text-[9px]" style={{ color: tierColor }}>{tierLabel}</span>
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
              const badgeFontSize = isDivView ? "11px" : isConfView ? "10px" : "9px";

              return (
                <div
                  key={team.abbr}
                  onClick={() => setSelectedTeam(isSelected ? null : team.abbr)}
                  className="rounded-xl cursor-pointer transition-all duration-150 hover:translate-y-[-2px] flex flex-col"
                  style={{
                    background: isSelected ? "rgba(0,229,255,0.08)" : "var(--panel)",
                    border: `1px solid ${isSelected ? "rgba(0,229,255,0.3)" : "var(--border)"}`,
                    padding: isDivView ? "24px" : isConfView ? "18px" : "14px",
                    boxShadow: isSelected ? "0 0 20px rgba(0,229,255,0.08)" : "none",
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
                          style={{ color: "var(--text3)", fontSize: isDivView ? "12px" : "10px" }}
                        >
                          {team.name}
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] uppercase flex-shrink-0" style={{ color: "var(--text3)" }}>
                      {isDivView ? team.conf.split(" ")[1] : team.conf}
                    </span>
                  </div>

                  {/* Team name for compact view */}
                  {!isDivView && !isConfView && (
                    <div className="text-[10px] mb-2.5" style={{ color: "var(--text3)" }}>
                      {team.name}
                    </div>
                  )}

                  {/* Need badges */}
                  <div className="flex flex-wrap gap-1.5 flex-1">
                    {team.needs.map(({ pos, tier }) => {
                      const posC = POS_COLORS[pos] || { color: "#8fa3bf", bg: "rgba(143,163,191,0.1)" };
                      return (
                        <span
                          key={pos}
                          className="rounded font-medium"
                          style={{
                            color: tier === 1 ? posC.color : `${posC.color}80`,
                            background: tier === 1 ? posC.bg : `${posC.bg.replace("0.1", "0.04")}`,
                            border: `1px solid ${tier === 1 ? `${posC.color}35` : `${posC.color}12`}`,
                            fontFamily: "var(--font-orbitron, monospace)",
                            fontSize: badgeFontSize,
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
                        opacity: 0.6,
                        fontSize: isDivView ? "15px" : "12px",
                        fontWeight: 600,
                      }}
                    >
                      {team.hashtag}
                    </span>
                  </div>
                </div>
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
                {selected.conf}
              </div>
            </div>

            <div className="p-5 flex-1">
              <div className="text-[9px] uppercase tracking-widest mb-3" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>
                Positional Needs
              </div>
              <div className="space-y-3">
                {selected.needs.map(({ pos, tier }) => {
                  const posC = POS_COLORS[pos] || { color: "#8fa3bf", bg: "rgba(143,163,191,0.1)" };
                  const tierLabel = tier === 1 ? "Critical" : tier === 2 ? "High" : "Moderate";
                  const tierColor = TIER_COLORS[tier as keyof typeof TIER_COLORS];
                  return (
                    <div
                      key={pos}
                      className="flex items-center justify-between p-3 rounded"
                      style={{ background: posC.bg, border: `1px solid ${posC.color}20` }}
                    >
                      <span
                        className="font-bold text-sm"
                        style={{ color: posC.color, fontFamily: "var(--font-orbitron, monospace)", letterSpacing: "0.08em" }}
                      >
                        {pos}
                      </span>
                      <span
                        className="text-[10px] px-2 py-0.5 rounded"
                        style={{
                          color: tierColor,
                          background: `${tierColor}15`,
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
                <div className="text-[9px] uppercase tracking-widest mb-2" style={{ color: "var(--text3)" }}>
                  Legend
                </div>
                {[
                  { tier: 1, label: "Critical Need", color: "var(--accent2)" },
                  { tier: 2, label: "High Need", color: "var(--gold)" },
                  { tier: 3, label: "Moderate Need", color: "var(--text3)" },
                ].map(({ tier, label, color }) => (
                  <div key={tier} className="flex items-center gap-2 mb-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                    <span className="text-xs" style={{ color: "var(--text2)" }}>{label}</span>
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
