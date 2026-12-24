#!/usr/bin/env node
/**
 * Past combine results for the "Is that a good 40?" page, from nflverse. Run it by hand once a
 * draft is over, so that class counts as history:
 *
 *   node scripts/build-combine-history.mjs
 *
 * COMBINE_FILE and PICKS_FILE can point at csv files already on disk.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/lib/combine-history");
const SOURCE = "https://github.com/nflverse/nflverse-data/releases/download";
/** Official electronic times start here; older ones do not compare well. */
const FIRST_YEAR = 2006;
/** There was no combine, so these are pro day results. */
const NO_COMBINE = 2021;

async function csv(file, url) {
  const text = file ? fs.readFileSync(file, "utf8") : await (await fetch(url, { signal: AbortSignal.timeout(60_000) })).text();
  const [head, ...lines] = text.trim().split(/\r?\n/).map((line) =>
    [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1]?.replaceAll('""', '"') ?? m[2]).trim()));
  return lines.map((cells) => Object.fromEntries(head.map((name, i) => [name, cells[i] === "NA" ? "" : cells[i] ?? ""])));
}

const combine = await csv(process.env.COMBINE_FILE, `${SOURCE}/combine/combine.csv`);
const picks = await csv(process.env.PICKS_FILE, `${SOURCE}/draft_picks/draft_picks.csv`);
const drafted = new Map(picks.filter((p) => p.pfr_player_id).map((p) => [p.pfr_player_id, p]));

const GROUPS = {
  QB: "QB", RB: "RB", WR: "WR", TE: "TE", OT: "OT", T: "OT", OG: "IOL", G: "IOL", C: "IOL",
  EDGE: "EDGE", DT: "DL", NT: "DL", ILB: "LB", LB: "LB", CB: "CB", S: "S", SAF: "S", FS: "S", SS: "S",
};

/** Our position. Some years only say "OL" or "DL", so the draft fills in the rest, or the player's weight. */
function positionOf(row, pick) {
  const broad = { OL: 1, DB: 1 };
  const pos = row.pos in broad ? pick?.position ?? "" : row.pos;
  const weight = Number(row.wt);
  if (pos === "DE" || pos === "DL") return weight ? (weight >= 285 ? "DL" : "EDGE") : null;
  if (pos === "OLB") return weight ? (weight >= 245 ? "EDGE" : "LB") : null;
  return GROUPS[pos] ?? null;
}

const DRILLS = ["forty", "vertical", "broad_jump", "bench", "cone", "shuttle"];
const byPosition = {};
let through = 0;
for (const row of combine) {
  const year = Number(row.season);
  if (year < FIRST_YEAR || year === NO_COMBINE) continue;
  const pick = drafted.get(row.pfr_id);
  const position = positionOf(row, pick);
  const results = DRILLS.map((drill) => Number(row[drill]) || 0);
  if (!position || !results.some(Boolean)) continue;
  through = Math.max(through, year);
  (byPosition[position] ??= []).push([row.player_name, year, Number(row.draft_ovr || pick?.pick) || 0, ...results]);
}

fs.mkdirSync(OUT, { recursive: true });
for (const [position, rows] of Object.entries(byPosition)) {
  rows.sort((a, b) => b[1] - a[1] || (a[2] || 999) - (b[2] || 999) || a[0].localeCompare(b[0]));
  fs.writeFileSync(path.join(OUT, `${position}.json`), `[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
  console.log(position, rows.length, "players,", rows.filter((r) => r[3]).length, "with a 40");
}
fs.writeFileSync(path.join(OUT, "years.json"), `${JSON.stringify({ first: FIRST_YEAR, through })}\n`);
