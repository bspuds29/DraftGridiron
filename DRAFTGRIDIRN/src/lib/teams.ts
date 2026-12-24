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
  { abbr: "ARI", name: "Arizona Cardinals", division: "NFC West", hashtag: "#BirdGang", critical: ["OT", "EDGE", "QB", "LB"], high: ["DL", "RB", "CB", "WR"] },
  { abbr: "ATL", name: "Atlanta Falcons", division: "NFC South", hashtag: "#RiseUp", critical: ["WR", "CB", "DL", "EDGE"], high: ["OT", "LB", "IOL", "RB"] },
  { abbr: "BAL", name: "Baltimore Ravens", division: "AFC North", hashtag: "#RavensFlock", critical: ["IOL", "WR", "OT", "TE"], high: ["CB", "EDGE", "DL", "LB"] },
  { abbr: "BUF", name: "Buffalo Bills", division: "AFC East", hashtag: "#BillsMafia", critical: ["EDGE", "WR", "LB", "DL"], high: ["S", "CB", "IOL", "OT"] },
  { abbr: "CAR", name: "Carolina Panthers", division: "NFC South", hashtag: "#KeepPounding", critical: ["TE", "WR", "OT", "CB"], high: ["DL", "S", "IOL", "EDGE"] },
  { abbr: "CHI", name: "Chicago Bears", division: "NFC North", hashtag: "#DaBears", critical: ["DL", "EDGE", "S", "WR"], high: ["IOL", "LB", "OT", "CB"] },
  { abbr: "CIN", name: "Cincinnati Bengals", division: "AFC North", hashtag: "#RuleTheJungle", critical: ["S", "CB", "LB", "EDGE"], high: ["DL", "OT", "IOL", "WR"] },
  { abbr: "CLE", name: "Cleveland Browns", division: "AFC North", hashtag: "#DawgPound", critical: ["OT", "WR", "CB", "EDGE"], high: ["QB", "TE", "IOL", "S"] },
  { abbr: "DAL", name: "Dallas Cowboys", division: "NFC East", hashtag: "#DallasCowboys", critical: ["CB", "EDGE", "LB", "S"], high: ["WR", "OT", "DL", "RB"] },
  { abbr: "DEN", name: "Denver Broncos", division: "AFC West", hashtag: "#BroncosCountry", critical: ["TE", "LB", "DL", "EDGE"], high: ["RB", "WR", "CB", "OT"] },
  { abbr: "DET", name: "Detroit Lions", division: "NFC North", hashtag: "#OnePride", critical: ["OT", "EDGE", "DL", "CB"], high: ["LB", "IOL", "RB", "S"] },
  { abbr: "GB", name: "Green Bay Packers", division: "NFC North", hashtag: "#GoPackGo", critical: ["CB", "DL", "EDGE", "OT"], high: ["LB", "IOL", "RB", "WR"] },
  { abbr: "HOU", name: "Houston Texans", division: "AFC South", hashtag: "#HtownMade", critical: ["DL", "OT", "IOL", "LB"], high: ["RB", "CB", "EDGE", "WR"] },
  { abbr: "IND", name: "Indianapolis Colts", division: "AFC South", hashtag: "#ForTheShoe", critical: ["LB", "EDGE", "WR", "DL"], high: ["S", "OT", "CB", "IOL"] },
  { abbr: "JAX", name: "Jacksonville Jaguars", division: "AFC South", hashtag: "#DUUUVAL", critical: ["LB", "DL", "RB", "S"], high: ["CB", "WR", "EDGE", "IOL"] },
  { abbr: "KC", name: "Kansas City Chiefs", division: "AFC West", hashtag: "#ChiefsKingdom", critical: ["CB", "EDGE", "WR", "OT"], high: ["TE", "S", "DL", "LB"] },
  { abbr: "LAC", name: "Los Angeles Chargers", division: "AFC West", hashtag: "#BoltUp", critical: ["EDGE", "IOL", "DL", "OT"], high: ["S", "CB", "WR", "TE"] },
  { abbr: "LAR", name: "Los Angeles Rams", division: "NFC West", hashtag: "#RamsHouse", critical: ["WR", "OT", "TE", "CB"], high: ["LB", "EDGE", "S", "DL"] },
  { abbr: "LV", name: "Las Vegas Raiders", division: "AFC West", hashtag: "#RaiderNation", critical: ["QB", "WR", "OT", "DL"], high: ["CB", "EDGE", "S", "RB"] },
  { abbr: "MIA", name: "Miami Dolphins", division: "AFC East", hashtag: "#GoFins", critical: ["CB", "WR", "EDGE", "OT"], high: ["S", "TE", "IOL", "DL"] },
  { abbr: "MIN", name: "Minnesota Vikings", division: "NFC North", hashtag: "#Skol", critical: ["S", "CB", "DL", "RB"], high: ["WR", "IOL", "EDGE", "TE"] },
  { abbr: "NE", name: "New England Patriots", division: "AFC East", hashtag: "#NEPats", critical: ["EDGE", "OT", "WR", "DL"], high: ["LB", "TE", "S", "IOL"] },
  { abbr: "NO", name: "New Orleans Saints", division: "NFC South", hashtag: "#Saints", critical: ["WR", "EDGE", "CB", "S"], high: ["DL", "LB", "TE", "IOL"] },
  { abbr: "NYG", name: "New York Giants", division: "NFC East", hashtag: "#Giants100", critical: ["LB", "WR", "S", "RB"], high: ["CB", "IOL", "DL", "OT"] },
  { abbr: "NYJ", name: "New York Jets", division: "AFC East", hashtag: "#JetUp", critical: ["LB", "WR", "CB", "EDGE"], high: ["QB", "DL", "IOL", "S"] },
  { abbr: "PHI", name: "Philadelphia Eagles", division: "NFC East", hashtag: "#FlyEaglesFly", critical: ["OT", "EDGE", "WR", "TE"], high: ["S", "IOL", "CB", "DL"] },
  { abbr: "PIT", name: "Pittsburgh Steelers", division: "AFC North", hashtag: "#HereWeGo", critical: ["OT", "WR", "IOL", "QB"], high: ["CB", "S", "DL", "LB"] },
  { abbr: "SEA", name: "Seattle Seahawks", division: "NFC West", hashtag: "#Seahawks", critical: ["CB", "RB", "EDGE", "IOL"], high: ["WR", "S", "DL", "OT"] },
  { abbr: "SF", name: "San Francisco 49ers", division: "NFC West", hashtag: "#FTTB", critical: ["OT", "EDGE", "WR", "TE"], high: ["CB", "S", "IOL", "DL"] },
  { abbr: "TB", name: "Tampa Bay Buccaneers", division: "NFC South", hashtag: "#WeAreTheKrewe", critical: ["EDGE", "LB", "TE", "CB"], high: ["IOL", "WR", "DL", "OT"] },
  { abbr: "TEN", name: "Tennessee Titans", division: "AFC South", hashtag: "#TitanUp", critical: ["RB", "EDGE", "LB", "WR"], high: ["IOL", "OT", "CB", "DL"] },
  { abbr: "WAS", name: "Washington Commanders", division: "NFC East", hashtag: "#RaiseHail", critical: ["WR", "RB", "S", "EDGE"], high: ["LB", "CB", "IOL", "DL"] },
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
