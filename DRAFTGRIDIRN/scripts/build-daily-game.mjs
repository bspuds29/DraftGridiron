#!/usr/bin/env node
/**
 * Puts the players of the daily guessing game in order, one per day, for one class.
 * Run it once per class: a new order would change the player on days people already played.
 *
 *   node scripts/build-daily-game.mjs --start 2026-12-24 [--year 2027] [--force]
 *
 * Only players with a photo and stats from last season, so every clue is real. The first week
 * comes from the top 25, so the game opens with names people know. After that two days in
 * three come from the top 100 and the third from the next 50. The next 50 after that are spares, for days
 * whose player has gone back to school by then.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const YEAR = Number(option("--year") ?? 2027);
const START = option("--start");
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), `../src/lib/classes/${YEAR}`);
const FILE = path.join(DIR, "daily-game.json");

if (!/^\d{4}-\d{2}-\d{2}$/.test(START ?? "")) throw new Error("--start YYYY-MM-DD is needed");
if (fs.existsSync(FILE) && !args.includes("--force")) throw new Error("daily-game.json exists already. A new order changes days people have played; use --force if you mean it.");

const load = (file) => JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8"));
const [{ prospects }, stats, photos] = ["consensus.json", "stats.json", "headshots.json"].map(load);
const NO_STATS = ["OT", "IOL", "LS"];
const playable = (p) => photos[p.slug] && stats[p.slug]?.statsByYear[YEAR - 1] && !NO_STATS.includes(p.position);

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
const between = (from, to) => shuffle(prospects.filter((p) => p.rank >= from && p.rank <= to && playable(p)));

const FIRST_WEEK = 7;
const stars = between(1, 25);
const harder = between(101, 150);
const order = [];
let known = [];
while (stars.length || known.length || harder.length) {
  // After the first week the stars left over join the rest of the top 100.
  if (order.length === FIRST_WEEK) known = shuffle([...stars.splice(0), ...between(26, 100)]);
  const wanted = order.length < FIRST_WEEK ? stars : order.length % 3 === 2 ? harder : known;
  const pool = wanted.length ? wanted : known.length ? known : harder;
  // Not the same position two days in a row, while there is a choice.
  const next = Math.max(0, pool.findIndex((p) => p.position !== order.at(-1)?.position));
  order.push(...pool.splice(next, 1));
}
const slugs = (list) => list.map((p) => p.slug);
fs.writeFileSync(FILE, `${JSON.stringify({ start: START, players: slugs(order), spares: slugs(between(151, 200)) }, null, 1)}\n`);
console.log(`${order.length} days from ${START}, ${order.filter((p, i) => i && p.position === order[i - 1].position).length} repeat the position of the day before`);
