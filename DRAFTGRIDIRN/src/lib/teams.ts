/** When the needs below were last reviewed. They combine six published lists of team needs. */
export const NEEDS_UPDATED = "2026-12-23";

/** The 32 NFL teams with their divisions and positional needs, in priority order. */
export interface Team {
  abbr: string;
  name: string;
  division: string;
  hashtag: string;
  /** The team color the logo for dark backgrounds reads best on. */
  color: string;
  /** Top-priority positions. */
  critical: string[];
  /** Second-priority positions. */
  high: string[];
}

export const TEAMS: Team[] = [
  { abbr: "ARI", name: "Arizona Cardinals", division: "NFC West", hashtag: "#BirdGang", color: "#97233f", critical: ["QB", "WR", "EDGE", "OT"], high: ["CB", "DL"] },
  { abbr: "ATL", name: "Atlanta Falcons", division: "NFC South", hashtag: "#RiseUp", color: "#a71930", critical: ["OT", "QB", "IOL", "CB"], high: ["S", "EDGE", "TE"] },
  { abbr: "BAL", name: "Baltimore Ravens", division: "AFC North", hashtag: "#RavensFlock", color: "#241773", critical: ["CB", "DL", "OT", "RB"], high: ["EDGE", "WR"] },
  { abbr: "BUF", name: "Buffalo Bills", division: "AFC East", hashtag: "#BillsMafia", color: "#00338d", critical: ["CB", "DL", "IOL", "LB"], high: ["S", "OT", "EDGE"] },
  { abbr: "CAR", name: "Carolina Panthers", division: "NFC South", hashtag: "#KeepPounding", color: "#0085ca", critical: ["EDGE", "IOL", "OT", "TE"], high: ["WR", "CB"] },
  { abbr: "CHI", name: "Chicago Bears", division: "NFC North", hashtag: "#DaBears", color: "#0b1c3a", critical: ["EDGE", "CB", "OT", "DL"], high: ["WR", "IOL"] },
  { abbr: "CIN", name: "Cincinnati Bengals", division: "AFC North", hashtag: "#RuleTheJungle", color: "#fb4f14", critical: ["CB", "LB", "RB", "IOL"], high: ["S", "OT"] },
  { abbr: "CLE", name: "Cleveland Browns", division: "AFC North", hashtag: "#DawgPound", color: "#ff3c00", critical: ["QB", "EDGE", "CB", "OT"], high: ["IOL", "WR", "TE", "DL"] },
  { abbr: "DAL", name: "Dallas Cowboys", division: "NFC East", hashtag: "#DallasCowboys", color: "#003594", critical: ["CB", "DL", "EDGE", "LB"], high: ["RB", "WR", "S"] },
  { abbr: "DEN", name: "Denver Broncos", division: "AFC West", hashtag: "#BroncosCountry", color: "#0a2343", critical: ["TE", "LB", "DL", "S"], high: ["IOL", "OT"] },
  { abbr: "DET", name: "Detroit Lions", division: "NFC North", hashtag: "#OnePride", color: "#0076b6", critical: ["CB", "EDGE", "S", "LB"], high: ["IOL", "OT"] },
  { abbr: "GB", name: "Green Bay Packers", division: "NFC North", hashtag: "#GoPackGo", color: "#203731", critical: ["IOL", "CB", "OT", "RB"], high: ["DL", "LB"] },
  { abbr: "HOU", name: "Houston Texans", division: "AFC South", hashtag: "#HtownMade", color: "#03202f", critical: ["IOL", "OT", "RB", "DL"], high: ["LB", "S"] },
  { abbr: "IND", name: "Indianapolis Colts", division: "AFC South", hashtag: "#ForTheShoe", color: "#002c5f", critical: ["WR", "DL", "QB", "IOL"], high: ["EDGE", "CB"] },
  { abbr: "JAX", name: "Jacksonville Jaguars", division: "AFC South", hashtag: "#DUUUVAL", color: "#006778", critical: ["IOL", "CB", "RB", "S"], high: ["LB", "DL", "OT"] },
  { abbr: "KC", name: "Kansas City Chiefs", division: "AFC West", hashtag: "#ChiefsKingdom", color: "#e31837", critical: ["OT", "TE", "WR", "LB"], high: ["EDGE", "S"] },
  { abbr: "LAC", name: "Los Angeles Chargers", division: "AFC West", hashtag: "#BoltUp", color: "#0080c6", critical: ["CB", "EDGE", "WR", "DL"], high: ["IOL", "LB"] },
  { abbr: "LAR", name: "Los Angeles Rams", division: "NFC West", hashtag: "#RamsHouse", color: "#003594", critical: ["WR", "OT", "IOL", "DL"], high: ["EDGE", "LB"] },
  { abbr: "LV", name: "Las Vegas Raiders", division: "AFC West", hashtag: "#RaiderNation", color: "#a5acaf", critical: ["WR", "CB", "DL", "IOL"], high: ["EDGE", "QB"] },
  { abbr: "MIA", name: "Miami Dolphins", division: "AFC East", hashtag: "#GoFins", color: "#008e97", critical: ["QB", "OT", "EDGE", "CB"], high: ["WR", "S"] },
  { abbr: "MIN", name: "Minnesota Vikings", division: "NFC North", hashtag: "#Skol", color: "#4f2683", critical: ["QB", "S", "IOL", "CB"], high: ["DL", "TE", "RB", "EDGE"] },
  { abbr: "NE", name: "New England Patriots", division: "AFC East", hashtag: "#NEPats", color: "#002a5c", critical: ["IOL", "S", "WR", "LB"], high: ["DL", "EDGE"] },
  { abbr: "NO", name: "New Orleans Saints", division: "NFC South", hashtag: "#Saints", color: "#d3bc8d", critical: ["EDGE", "DL", "CB", "RB"], high: ["S", "IOL"] },
  { abbr: "NYG", name: "New York Giants", division: "NFC East", hashtag: "#Giants100", color: "#0b2265", critical: ["DL", "IOL", "WR", "CB"], high: ["RB", "QB"] },
  { abbr: "NYJ", name: "New York Jets", division: "AFC East", hashtag: "#JetUp", color: "#125740", critical: ["QB", "LB", "WR", "DL"], high: ["IOL", "CB", "OT"] },
  { abbr: "PHI", name: "Philadelphia Eagles", division: "NFC East", hashtag: "#FlyEaglesFly", color: "#004c54", critical: ["OT", "TE", "EDGE", "S"], high: ["IOL", "CB", "DL", "LB"] },
  { abbr: "PIT", name: "Pittsburgh Steelers", division: "AFC North", hashtag: "#HereWeGo", color: "#ffb612", critical: ["QB", "CB", "S", "WR"], high: ["IOL", "OT"] },
  { abbr: "SEA", name: "Seattle Seahawks", division: "NFC West", hashtag: "#Seahawks", color: "#002a5c", critical: ["EDGE", "IOL", "WR", "OT"], high: ["CB", "TE"] },
  { abbr: "SF", name: "San Francisco 49ers", division: "NFC West", hashtag: "#FTTB", color: "#aa0000", critical: ["IOL", "EDGE", "OT", "WR"], high: ["CB", "S", "DL"] },
  { abbr: "TB", name: "Tampa Bay Buccaneers", division: "NFC South", hashtag: "#WeAreTheKrewe", color: "#bd1c36", critical: ["DL", "EDGE", "IOL", "WR"], high: ["QB", "CB", "TE"] },
  { abbr: "TEN", name: "Tennessee Titans", division: "AFC South", hashtag: "#TitanUp", color: "#4495d2", critical: ["DL", "OT", "EDGE", "CB"], high: ["RB", "IOL", "WR", "S"] },
  { abbr: "WAS", name: "Washington Commanders", division: "NFC East", hashtag: "#RaiseHail", color: "#5a1414", critical: ["CB", "IOL", "EDGE", "WR"], high: ["DL", "RB"] },
];

export const TEAM_ABBRS = TEAMS.map((t) => t.abbr);

export const TEAM_NAMES: Record<string, string> = Object.fromEntries(TEAMS.map((t) => [t.abbr, t.name]));

/** "Miami Dolphins" as "miami-dolphins", the address of the team's page. */
export const teamSlug = (team: Team) => team.name.toLowerCase().replaceAll(" ", "-");

/** "Miami Dolphins" as ["Miami", "Dolphins"]. */
export function splitTeamName(name: string): [city: string, nickname: string] {
  const i = name.lastIndexOf(" ");
  return [name.slice(0, i), name.slice(i + 1)];
}

const REGIONS = ["East", "North", "South", "West"];

function divisionsOf(conference: "AFC" | "NFC") {
  return REGIONS.map((region) => {
    const div = `${conference} ${region}`;
    return { div, teams: TEAMS.filter((t) => t.division === div).map((t) => t.abbr) };
  });
}

export const AFC_DIVS = divisionsOf("AFC");
export const NFC_DIVS = divisionsOf("NFC");
