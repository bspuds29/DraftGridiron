#!/usr/bin/env node
/**
 * College stats, player profiles, headshots, listed size and conference for everyone on a class's
 * consensus board, from the College Football Data API and ESPN's image server.
 * Run it after refresh-class.mjs, so players who just joined the board are covered.
 *
 *   node --env-file=.env.local scripts/fetch-player-data.mjs [--year 2027] [--dry-run]
 *
 * Players are found on a college roster first. The roster id then finds their stats at
 * every school they played for, and their photo. Past seasons are only downloaded again
 * when someone new is on the board. Nothing is written if any download fails.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readProfiles } from "./player-profile.mjs";
import { nameKey } from "./refresh-class.mjs";

const args = process.argv.slice(2);
const YEAR = Number(args.includes("--year") ? args[args.indexOf("--year") + 1] : 2027);
const DRY_RUN = args.includes("--dry-run");
const SEASON = YEAR - 1;
const PAST_SEASONS = [1, 2, 3, 4, 5].map((n) => SEASON - n);
const CLASS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), `../src/lib/classes/${YEAR}`);

// Forgiving about how the key was pasted: spaces, quotes or a leading "Bearer".
const API_KEY = process.env.CFBD_API_KEY?.replace(/["'\s]/g, "").replace(/^(Authorization:)?Bearer/i, "");
if (!API_KEY) {
  console.error("CFBD_API_KEY is not set. Add it to .env.local (see README).");
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** One request at a time: the API refuses parallel ones and needs a pause after a few big ones. */
async function api(endpoint) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://api.collegefootballdata.com${endpoint}`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
      signal: AbortSignal.timeout(60_000),
    });
    if (res.ok) return res.json();
    if (res.status === 401) throw new Error("CollegeFootballData rejected CFBD_API_KEY (HTTP 401)");
    if (res.status !== 429 || attempt === 6) throw new Error(`HTTP ${res.status} for ${endpoint}`);
    await sleep(attempt * 5_000);
  }
}

// ── Names ────────────────────────────────────────────────────────────────────

/** Our school names where the API uses another one. */
const API_SCHOOLS = { "Miami (FL)": "Miami", Mississippi: "Ole Miss", UMass: "Massachusetts", USF: "South Florida" };
const OUR_SCHOOLS = Object.fromEntries(Object.entries(API_SCHOOLS).map(([ours, theirs]) => [theirs, ours]));
const apiSchool = (school) => API_SCHOOLS[school] ?? school;
const ourSchool = (school) => OUR_SCHOOLS[school] ?? school;

const CONFERENCES = {
  "American Athletic": "AAC", "Mountain West": "MWC", "Conference USA": "CUSA", "Mid-American": "MAC",
  "FBS Independents": "Ind.",
};

const OFFENSIVE_LINE = ["OL", "OT", "G", "C", "OG", "IOL"];
const DEFENDERS = ["DL", "DE", "DT", "NT", "EDGE", "LB", "DB", "CB", "S"];
const ROSTER_POSITIONS = {
  QB: ["QB"], RB: ["RB", "FB"], WR: ["WR"], TE: ["TE"], OT: OFFENSIVE_LINE, IOL: OFFENSIVE_LINE,
  EDGE: DEFENDERS, DL: DEFENDERS, LB: DEFENDERS, CB: DEFENDERS, S: DEFENDERS, K: ["PK", "K", "P"], P: ["P", "PK"], LS: ["LS"],
};

/**
 * Finds a prospect on a roster: by name and school; then by surname, school and position
 * when the first names share a start (Cam / Cameron); then by a name only one player in
 * the country has at that position, for boards that still list an old school.
 */
function rosterMatcher(roster) {
  const people = roster.filter((p) => p.firstName && p.lastName).map((p) => ({ ...p, key: nameKey(`${p.firstName} ${p.lastName}`) }));
  const byName = Map.groupBy(people, (p) => p.key);
  const bySurname = Map.groupBy(people, (p) => `${p.key.split(" ").at(-1)}|${p.team}`);
  const only = (list) => (list.length === 1 ? list[0] : undefined);
  return (prospect) => {
    const key = nameKey(prospect.name);
    const school = apiSchool(prospect.school);
    const plays = (p) => ROSTER_POSITIONS[prospect.position].includes(p.position);
    const namesakes = byName.get(key) ?? [];
    const here = namesakes.filter((p) => p.team === school);
    const start = key.slice(0, 2);
    return only(here) ?? only(here.filter(plays))
      ?? only((bySurname.get(`${key.split(" ").at(-1)}|${school}`) ?? []).filter((p) => plays(p) && p.key.startsWith(start)))
      ?? only(namesakes.filter(plays));
  };
}

// ── Stats ────────────────────────────────────────────────────────────────────

const PASSING = { completions: "COMPLETIONS", attempts: "ATT", yards: "YDS", tds: "TD", ints: "INT", pct: "PCT", ypa: "YPA" };
const RECEIVING = { receptions: "REC", rec_yds: "YDS", rec_tds: "TD" };
const DEFENSE = { defensive: { tackles: "TOT", solo: "SOLO", tfl: "TFL", sacks: "SACKS", pbu: "PD", td: "TD", qb_hurries: "QB HUR" }, interceptions: { ints: "INT" } };
const CATCHING = { receiving: { ...RECEIVING, rec_avg: "YPR", long: "LONG" } };
/** The site's stat names, by API category, for each position. Linemen have none. */
const FIELDS = {
  QB: { passing: PASSING, rushing: { rush_att: "CAR", rush_yds: "YDS", rush_tds: "TD" } },
  RB: { rushing: { carries: "CAR", rush_yds: "YDS", rush_tds: "TD", rush_avg: "YPC", long: "LONG" }, receiving: RECEIVING },
  WR: CATCHING, TE: CATCHING,
  EDGE: DEFENSE, DL: DEFENSE, LB: DEFENSE, CB: DEFENSE, S: DEFENSE,
  K: { kicking: { fgm: "FGM", fga: "FGA", fg_pct: "PCT", long: "LONG", xpm: "XPM", xpa: "XPA" } },
  P: { punting: { punts: "NO", yds: "YDS", avg: "YPP", long: "LONG", inside_20: "In 20", touchbacks: "TB" } },
};
/** Career rates come from career totals: [made, tried]. */
const RATES = {
  pct: ["completions", "attempts"], ypa: ["yards", "attempts"], rush_avg: ["rush_yds", "carries"],
  rec_avg: ["rec_yds", "receptions"], fg_pct: ["fgm", "fga"], avg: ["yds", "punts"],
};

/** One player's season: raw[category][type] in, the site's stat names out. */
function seasonLine(raw, position) {
  const line = {};
  for (const [category, fields] of Object.entries(FIELDS[position] ?? {})) {
    for (const [field, type] of Object.entries(fields)) {
      const value = raw[category]?.[type];
      if (value !== undefined) line[field] = Number(value);
    }
  }
  if (!Object.keys(line).length) return null;
  // The API has no interception row for a defender without one.
  if (raw.defensive && FIELDS[position] === DEFENSE) line.ints ??= 0;
  return { team: ourSchool(raw.team), ...line };
}

function careerLine(seasons) {
  const career = { seasons: seasons.length };
  for (const season of seasons) {
    for (const [field, value] of Object.entries(season)) {
      if (field === "team" || field in RATES) continue;
      career[field] = field === "long" ? Math.max(career.long ?? value, value) : (career[field] ?? 0) + value;
    }
  }
  for (const [rate, [made, tried]] of Object.entries(RATES)) {
    if (career[tried] && career[made] !== undefined) career[rate] = Math.round((career[made] / career[tried]) * 1000) / 1000;
  }
  return career;
}

/** Player id → { team, category: { type: value } } for one season, for the ids asked for. */
async function readSeason(year, ids) {
  const players = new Map();
  for (const row of await api(`/stats/player/season?year=${year}`)) {
    if (!ids.has(row.playerId)) continue;
    const raw = players.get(row.playerId) ?? { team: row.team };
    (raw[row.category] ??= {})[row.statType] = row.stat;
    players.set(row.playerId, raw);
  }
  return players;
}

// ── Headshots ────────────────────────────────────────────────────────────────

const photoUrl = (id) => `https://a.espncdn.com/i/headshots/college-football/players/full/${id}.png`;

/** Photos that really exist. Known ones are kept without asking again. */
async function readHeadshots(players, known) {
  const headshots = {};
  const queue = Object.entries(players);
  const worker = async () => {
    for (let next = queue.pop(); next; next = queue.pop()) {
      const [slug, { id }] = next;
      const url = photoUrl(id);
      const exists = known[slug] === url
        || await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(15_000) }).then((r) => r.ok, () => false);
      if (exists) headshots[slug] = url;
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return headshots;
}

// ── Run ──────────────────────────────────────────────────────────────────────

const load = (file) => {
  const target = path.join(CLASS_DIR, file);
  return fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, "utf8")) : {};
};
function save(file, data) {
  const sorted = Object.fromEntries(Object.entries(data).sort(([a], [b]) => (a < b ? -1 : 1)));
  if (JSON.stringify(sorted) === JSON.stringify(load(file))) return console.log(`${file}: no changes`);
  if (DRY_RUN) return console.log(`${file}: would change (dry run)`);
  fs.writeFileSync(path.join(CLASS_DIR, file), `${JSON.stringify(sorted, null, 1)}\n`);
  console.log(`${file}: written`);
}

const { prospects } = load("consensus.json");
const [oldPlayers, oldStats, oldHeadshots, oldProfiles] = ["players.json", "stats.json", "headshots.json", "profile.json"].map(load);

const conferences = new Map((await api(`/teams?year=${SEASON}`)).map((t) => [t.school, CONFERENCES[t.conference] ?? t.conference]));
const onRoster = rosterMatcher(await api(`/roster?year=${SEASON}`));
const wasOnRoster = rosterMatcher(await api(`/roster?year=${SEASON - 1}`));

const players = {};
const people = [];
const missing = [];
const owners = new Map();
for (const prospect of prospects) {
  const current = onRoster(prospect);
  const person = current ?? wasOnRoster(prospect);
  const conference = conferences.get(apiSchool(prospect.school));
  if (!conference) console.log(`No conference found for ${prospect.school}`);
  if (!person) { missing.push(`${prospect.name} (#${prospect.rank}, ${prospect.position}, ${prospect.school})`); continue; }
  if (owners.has(person.id)) console.log(`Same player twice on the board? ${owners.get(person.id)} / ${prospect.name}`);
  owners.set(person.id, prospect.name);
  if (person.team !== apiSchool(prospect.school)) console.log(`Different school: ${prospect.name}, board ${prospect.school}, roster ${person.team}`);
  people.push({ key: prospect.slug, id: person.id, position: prospect.position, team: current?.team });
  players[prospect.slug] = {
    id: person.id,
    conference,
    height_in: person.height >= 60 && person.height <= 84 ? person.height : undefined,
    weight_lbs: person.weight >= 140 && person.weight <= 420 ? person.weight : undefined,
  };
}
console.log(`${owners.size} of ${prospects.length} prospects found on a roster`);
if (missing.length) console.log(`Not found:\n  ${missing.join("\n  ")}`);

const ids = new Set(owners.keys());
const everyoneKnown = Object.entries(players).every(([slug, p]) => oldPlayers[slug]?.id === p.id);
const seasons = new Map([[SEASON, await readSeason(SEASON, ids)]]);
if (!everyoneKnown) for (const year of PAST_SEASONS) seasons.set(year, await readSeason(year, ids));

const stats = {};
for (const { slug, position } of prospects) {
  if (!players[slug]) continue;
  const statsByYear = {};
  for (const year of [...PAST_SEASONS, SEASON]) {
    const raw = seasons.get(year)?.get(players[slug].id);
    const line = seasons.has(year) ? raw && seasonLine(raw, position) : oldStats[slug]?.statsByYear[year];
    if (line) statsByYear[year] = line;
  }
  const years = Object.keys(statsByYear).map(Number);
  if (years.length) stats[slug] = { statsByYear, career: careerLine(Object.values(statsByYear)), mostRecentYear: Math.max(...years) };
}
const knownProfiles = everyoneKnown && Object.values(oldProfiles).some((p) => p.recruit?.year) ? oldProfiles : undefined;
const profiles = await readProfiles(api, SEASON, people, knownProfiles);
// A fifth season uses up a player's college years, so he is in the draft without declaring.
for (const slug of Object.keys(players)) {
  const first = Math.min(profiles[slug]?.recruit?.year ?? Infinity, ...Object.keys(stats[slug]?.statsByYear ?? {}).map(Number));
  if (first <= SEASON - 4) players[slug].final_season = true;
}
const headshots = await readHeadshots(players, oldHeadshots);
console.log(`${Object.keys(stats).length} with stats, ${Object.keys(headshots).length} with a photo`);

save("players.json", players);
save("stats.json", stats);
save("profile.json", profiles);
save("headshots.json", headshots);
