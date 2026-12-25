#!/usr/bin/env node
/**
 * What each team did in the last ten drafts, for the team pages, and who each college sent to the
 * NFL, for the college pages, from nflverse. Run it by hand once a draft is over:
 *
 *   node scripts/build-team-history.mjs
 *
 * PICKS_FILE, TRADES_FILE and COMBINE_FILE can point at csv files already on disk.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const LIB = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/lib");
const SOURCE = "https://github.com/nflverse/nflverse-data/releases/download";
const YEARS = 10;
/** Later picks say less about what a team wanted. */
const ROUNDS = 3;

async function csv(file, url) {
  const text = file ? fs.readFileSync(file, "utf8") : await (await fetch(url, { signal: AbortSignal.timeout(60_000) })).text();
  const [head, ...lines] = text.trim().split(/\r?\n/).map((line) =>
    [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1]?.replaceAll('""', '"') ?? m[2]).trim()));
  return lines.map((cells) => Object.fromEntries(head.map((name, i) => [name, cells[i] === "NA" ? "" : cells[i] ?? ""])));
}

const [picks, trades, combine] = await Promise.all([
  csv(process.env.PICKS_FILE, `${SOURCE}/draft_picks/draft_picks.csv`),
  csv(process.env.TRADES_FILE, `${SOURCE}/trades/trades.csv`),
  csv(process.env.COMBINE_FILE, `${SOURCE}/combine/combine.csv`),
]);

/** The files spell some teams differently, and some teams have moved. */
const TEAM = { GNB: "GB", KAN: "KC", LVR: "LV", OAK: "LV", NOR: "NO", NWE: "NE", SFO: "SF", TAM: "TB", LA: "LAR", STL: "LAR", SDG: "LAC", SD: "LAC" };
const team = (abbr) => TEAM[abbr] ?? abbr;

const plain = (name) => name.normalize("NFD").replace(/[^a-zA-Z ]/g, "").replace(/ (jr|sr|ii|iii|iv|v)$/i, "").replaceAll(" ", "").toLowerCase();

/** Positions from our own boards, which tell tackles from guards and corners from safeties. */
const boards = {};
for (const line of fs.readFileSync(path.join(LIB, "redraft-boards.ts"), "utf8").split("\n")) {
  const year = line.match(/^ {2}(\d{4}): \[/);
  if (year) boards.now = boards[year[1]] = {};
  const player = line.match(/name: "(.+?)", position: "(\w+)"/);
  if (player) boards.now[plain(player[1])] ??= player[2];
}

const measured = new Map(combine.filter((r) => r.pfr_id).map((r) => [r.pfr_id, r]));
const GROUPS = {
  QB: "QB", RB: "RB", FB: "RB", WR: "WR", TE: "TE", T: "OT", OT: "OT", G: "IOL", OG: "IOL", C: "IOL", IOL: "IOL",
  EDGE: "EDGE", DT: "DL", NT: "DL", ILB: "LB", LB: "LB", CB: "CB", S: "S", SAF: "S", FS: "S", SS: "S", K: "K", P: "P", LS: "LS",
};

/** Their names were different on our boards, and the records are too broad to work it out. */
const BY_HAND = { "2019 Josh Hines-Allen": "EDGE", "2023 Quan Martin": "S", "2024 Olu Fashanu": "OT" };

/** The records shorten school names. */
const SCHOOL = {
  "Boston Col.": "Boston College", "Central Florida": "UCF", "Texas-San Antonio": "UTSA", "North Carolina St.": "NC State",
  Connecticut: "UConn", "South Florida": "USF", "Ala-Birmingham": "UAB", Massachusetts: "UMass", "Texas-El Paso": "UTEP",
  "Middle Tenn. St.": "Middle Tennessee", "S.F. Austin": "Stephen F. Austin", "La-Monroe": "UL Monroe",
};
const school = (name) => SCHOOL[name] ?? name.replace(/ St\.$/, " State");

function positionOf(pick) {
  const known = BY_HAND[`${pick.season} ${pick.pfr_player_name}`];
  if (known) return known;
  const ours = boards[pick.season]?.[plain(pick.pfr_player_name)];
  const row = measured.get(pick.pfr_player_id);
  const listed = pick.position;
  // Ends: big ones play inside. Our boards call some of the smaller ones linemen.
  if (["DE", "DL"].includes(listed)) {
    if (ours === "EDGE") return "EDGE";
    const weight = Number(row?.wt);
    return weight ? (weight >= (listed === "DL" && ours === "DL" ? 275 : 285) ? "DL" : "EDGE") : GROUPS[row?.pos] ?? (listed === "DE" ? "EDGE" : ours);
  }
  if (["OLB", "LB"].includes(listed)) return ["EDGE", "DL"].includes(ours) ? "EDGE" : ours === "LB" ? "LB" : Number(row?.wt) >= 245 && listed === "OLB" ? "EDGE" : "LB";
  if (["OL", "T", "G", "OT", "OG", "C"].includes(listed) && ["OT", "IOL"].includes(ours)) return ours;
  if (["DB", "CB", "S", "SAF"].includes(listed) && ["CB", "S"].includes(ours)) return ours;
  return GROUPS[listed] ?? GROUPS[row?.pos] ?? ours;
}

const last = Math.max(...picks.map((p) => Number(p.season)));
const first = last - YEARS + 1;
const teams = {};
const of = (abbr) => (teams[abbr] ??= { firsts: [], positions: {}, up: 0, down: 0 });
const unknown = [];
const colleges = {};

for (const pick of picks) {
  if (Number(pick.season) < first) continue;
  const owner = of(team(pick.team));
  // A few players never went to college.
  const college = pick.college && (colleges[school(pick.college)] ??= { drafted: Array(YEARS).fill(0), firsts: [] });
  if (college) college.drafted[last - Number(pick.season)] += 1;
  if (Number(pick.round) > ROUNDS) continue;
  const position = positionOf(pick);
  if (!position) unknown.push(`${pick.season} #${pick.pick} ${pick.pfr_player_name} ${pick.position}`);
  owner.positions[position] = (owner.positions[position] ?? 0) + 1;
  if (pick.round === "1") owner.firsts.push([Number(pick.season), Number(pick.pick), pick.pfr_player_name, position, school(pick.college)]);
  if (pick.round === "1") college.firsts.push([Number(pick.season), Number(pick.pick), pick.pfr_player_name, position, team(pick.team)]);
}
if (unknown.length) throw new Error(`No position for ${unknown.join(", ")}`);

/**
 * Trades of nothing but picks, made in the year of the draft, where both teams sent a pick in
 * that draft. Whoever got the earliest one moved up. A pick's row can name the player it became.
 */
for (const rows of Map.groupBy(trades, (t) => t.trade_id).values()) {
  const year = Number(rows[0].trade_date.slice(0, 4));
  if (year < first || year > last || rows.some((r) => !r.pick_season)) continue;
  const now = rows.filter((r) => Number(r.pick_season) === year && r.pick_number);
  if (new Set(rows.flatMap((r) => [r.gave, r.received])).size !== 2 || new Set(now.map((r) => r.gave)).size !== 2) continue;
  const best = now.reduce((a, b) => (Number(b.pick_number) < Number(a.pick_number) ? b : a));
  of(team(best.received)).up += 1;
  of(team(best.gave)).down += 1;
}

for (const { firsts } of [...Object.values(teams), ...Object.values(colleges)]) firsts.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
const rows = (data) => Object.keys(data).sort().map((key) => `${JSON.stringify(key)}:${JSON.stringify(data[key])}`).join(",\n");
fs.writeFileSync(path.join(LIB, "team-history.json"), `{"first":${first},"last":${last},"rounds":${ROUNDS},"teams":{\n${
  rows(teams)}\n}}\n`);
fs.writeFileSync(path.join(LIB, "college-history.json"), `{"first":${first},"last":${last},"colleges":{\n${rows(colleges)}\n}}\n`);
console.log(`${Object.keys(teams).length} teams, ${Object.keys(colleges).length} colleges, ${first} to ${last}`);
