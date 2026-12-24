/** When the needs below were last reviewed. They combine six published lists of team needs. */
export const NEEDS_UPDATED = "2026-12-23";

/** The 32 NFL teams with their divisions and positional needs, in priority order. */
export interface Team {
  abbr: string;
  name: string;
  division: string;
  hashtag: string;
  /** Top-priority positions. */
  critical: string[];
  /** Second-priority positions. */
  high: string[];
}

export const TEAMS: Team[] = [
  { abbr: "ARI", name: "Arizona Cardinals", division: "NFC West", hashtag: "#BirdGang", critical: ["QB", "WR", "EDGE", "OT"], high: ["CB", "DL"] },
  { abbr: "ATL", name: "Atlanta Falcons", division: "NFC South", hashtag: "#RiseUp", critical: ["OT", "QB", "IOL", "CB"], high: ["S", "EDGE", "TE"] },
  { abbr: "BAL", name: "Baltimore Ravens", division: "AFC North", hashtag: "#RavensFlock", critical: ["CB", "DL", "OT", "RB"], high: ["EDGE", "WR"] },
  { abbr: "BUF", name: "Buffalo Bills", division: "AFC East", hashtag: "#BillsMafia", critical: ["CB", "DL", "IOL", "LB"], high: ["S", "OT", "EDGE"] },
  { abbr: "CAR", name: "Carolina Panthers", division: "NFC South", hashtag: "#KeepPounding", critical: ["EDGE", "IOL", "OT", "TE"], high: ["WR", "CB"] },
  { abbr: "CHI", name: "Chicago Bears", division: "NFC North", hashtag: "#DaBears", critical: ["EDGE", "CB", "OT", "DL"], high: ["WR", "IOL"] },
  { abbr: "CIN", name: "Cincinnati Bengals", division: "AFC North", hashtag: "#RuleTheJungle", critical: ["CB", "LB", "RB", "IOL"], high: ["S", "OT"] },
  { abbr: "CLE", name: "Cleveland Browns", division: "AFC North", hashtag: "#DawgPound", critical: ["QB", "EDGE", "CB", "OT"], high: ["IOL", "WR", "TE", "DL"] },
  { abbr: "DAL", name: "Dallas Cowboys", division: "NFC East", hashtag: "#DallasCowboys", critical: ["CB", "DL", "EDGE", "LB"], high: ["RB", "WR", "S"] },
  { abbr: "DEN", name: "Denver Broncos", division: "AFC West", hashtag: "#BroncosCountry", critical: ["TE", "LB", "DL", "S"], high: ["IOL", "OT"] },
  { abbr: "DET", name: "Detroit Lions", division: "NFC North", hashtag: "#OnePride", critical: ["CB", "EDGE", "S", "LB"], high: ["IOL", "OT"] },
  { abbr: "GB", name: "Green Bay Packers", division: "NFC North", hashtag: "#GoPackGo", critical: ["IOL", "CB", "OT", "RB"], high: ["DL", "LB"] },
  { abbr: "HOU", name: "Houston Texans", division: "AFC South", hashtag: "#HtownMade", critical: ["IOL", "OT", "RB", "DL"], high: ["LB", "S"] },
  { abbr: "IND", name: "Indianapolis Colts", division: "AFC South", hashtag: "#ForTheShoe", critical: ["WR", "DL", "QB", "IOL"], high: ["EDGE", "CB"] },
  { abbr: "JAX", name: "Jacksonville Jaguars", division: "AFC South", hashtag: "#DUUUVAL", critical: ["IOL", "CB", "RB", "S"], high: ["LB", "DL", "OT"] },
  { abbr: "KC", name: "Kansas City Chiefs", division: "AFC West", hashtag: "#ChiefsKingdom", critical: ["OT", "TE", "WR", "LB"], high: ["EDGE", "S"] },
  { abbr: "LAC", name: "Los Angeles Chargers", division: "AFC West", hashtag: "#BoltUp", critical: ["CB", "EDGE", "WR", "DL"], high: ["IOL", "LB"] },
  { abbr: "LAR", name: "Los Angeles Rams", division: "NFC West", hashtag: "#RamsHouse", critical: ["WR", "OT", "IOL", "DL"], high: ["EDGE", "LB"] },
  { abbr: "LV", name: "Las Vegas Raiders", division: "AFC West", hashtag: "#RaiderNation", critical: ["WR", "CB", "DL", "IOL"], high: ["EDGE", "QB"] },
  { abbr: "MIA", name: "Miami Dolphins", division: "AFC East", hashtag: "#GoFins", critical: ["QB", "OT", "EDGE", "CB"], high: ["WR", "S"] },
  { abbr: "MIN", name: "Minnesota Vikings", division: "NFC North", hashtag: "#Skol", critical: ["QB", "S", "IOL", "CB"], high: ["DL", "TE", "RB", "EDGE"] },
  { abbr: "NE", name: "New England Patriots", division: "AFC East", hashtag: "#NEPats", critical: ["IOL", "S", "WR", "LB"], high: ["DL", "EDGE"] },
  { abbr: "NO", name: "New Orleans Saints", division: "NFC South", hashtag: "#Saints", critical: ["EDGE", "DL", "CB", "RB"], high: ["S", "IOL"] },
  { abbr: "NYG", name: "New York Giants", division: "NFC East", hashtag: "#Giants100", critical: ["DL", "IOL", "WR", "CB"], high: ["RB", "QB"] },
  { abbr: "NYJ", name: "New York Jets", division: "AFC East", hashtag: "#JetUp", critical: ["QB", "LB", "WR", "DL"], high: ["IOL", "CB", "OT"] },
  { abbr: "PHI", name: "Philadelphia Eagles", division: "NFC East", hashtag: "#FlyEaglesFly", critical: ["OT", "TE", "EDGE", "S"], high: ["IOL", "CB", "DL", "LB"] },
  { abbr: "PIT", name: "Pittsburgh Steelers", division: "AFC North", hashtag: "#HereWeGo", critical: ["QB", "CB", "S", "WR"], high: ["IOL", "OT"] },
  { abbr: "SEA", name: "Seattle Seahawks", division: "NFC West", hashtag: "#Seahawks", critical: ["EDGE", "IOL", "WR", "OT"], high: ["CB", "TE"] },
  { abbr: "SF", name: "San Francisco 49ers", division: "NFC West", hashtag: "#FTTB", critical: ["IOL", "EDGE", "OT", "WR"], high: ["CB", "S", "DL"] },
  { abbr: "TB", name: "Tampa Bay Buccaneers", division: "NFC South", hashtag: "#WeAreTheKrewe", critical: ["DL", "EDGE", "IOL", "WR"], high: ["QB", "CB", "TE"] },
  { abbr: "TEN", name: "Tennessee Titans", division: "AFC South", hashtag: "#TitanUp", critical: ["DL", "OT", "EDGE", "CB"], high: ["RB", "IOL", "WR", "S"] },
  { abbr: "WAS", name: "Washington Commanders", division: "NFC East", hashtag: "#RaiseHail", critical: ["CB", "IOL", "EDGE", "WR"], high: ["DL", "RB"] },
];

export const TEAM_ABBRS = TEAMS.map((t) => t.abbr);

export const TEAM_NAMES: Record<string, string> = Object.fromEntries(TEAMS.map((t) => [t.abbr, t.name]));

const REGIONS = ["East", "North", "South", "West"];

function divisionsOf(conference: "AFC" | "NFC") {
  return REGIONS.map((region) => {
    const div = `${conference} ${region}`;
    return { div, teams: TEAMS.filter((t) => t.division === div).map((t) => t.abbr) };
  });
}

export const AFC_DIVS = divisionsOf("AFC");
export const NFC_DIVS = divisionsOf("NFC");
