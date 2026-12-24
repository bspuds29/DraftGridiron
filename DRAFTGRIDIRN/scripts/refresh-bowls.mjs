#!/usr/bin/env node
/**
 * The bowl and playoff games still to be played, for the Who to Watch page, from the
 * College Football Data API. The next playoff round appears once its teams are known.
 *
 *   node --env-file=.env.local scripts/refresh-bowls.mjs [--year 2027] [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const YEAR = Number(args.includes("--year") ? args[args.indexOf("--year") + 1] : 2027);
const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), `../src/lib/classes/${YEAR}/bowls.json`);

// Forgiving about how the key was pasted: spaces, quotes or a leading "Bearer".
const API_KEY = process.env.CFBD_API_KEY?.replace(/["'\s]/g, "").replace(/^(Authorization:)?Bearer/i, "");
if (!API_KEY) {
  console.error("CFBD_API_KEY is not set. Add it to .env.local (see README).");
  process.exit(1);
}

async function api(endpoint) {
  const res = await fetch(`https://api.collegefootballdata.com${endpoint}?year=${YEAR - 1}&seasonType=postseason&classification=fbs`, {
    headers: { Authorization: `Bearer ${API_KEY}` },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${endpoint}`);
  return res.json();
}

/** The API's school names where the board uses another one. */
const OUR_SCHOOLS = { Miami: "Miami (FL)", "Ole Miss": "Mississippi", Massachusetts: "UMass", "South Florida": "USF" };
const side = (name, id) => ({ school: OUR_SCHOOLS[name] ?? name, id });

/** "College Football Playoff Quarterfinal at the Vrbo Fiesta Bowl" becomes "Playoff quarterfinal, Vrbo Fiesta Bowl". */
function gameName(notes) {
  const playoff = notes?.match(/^College Football Playoff (.+?)(?: Game)?(?: at the (.+?))?(?: Presented by .+)?$/);
  if (!playoff) return notes ?? "";
  const [, round, bowl] = playoff;
  const stage = /championship/i.test(round) ? "National championship" : `Playoff ${round.toLowerCase()}`;
  return bowl ? `${stage}, ${bowl}` : stage;
}

const [all, media] = [await api("/games"), await api("/games/media")];
if (!all.length) {
  console.log(`No bowl games for the ${YEAR - 1} season yet`);
  process.exit(0);
}
const channels = Map.groupBy(media.filter((m) => m.mediaType === "tv"), (m) => m.id);
const isFinal = (g) => /championship/i.test(g.notes ?? "") && /playoff/i.test(g.notes ?? "");

const next = {
  /** True once the national championship has been played. */
  over: all.some((g) => isFinal(g) && g.completed),
  games: all
    .filter((g) => !g.completed && g.homeTeam && g.awayTeam && !/^TBD$/i.test(g.homeTeam) && !/^TBD$/i.test(g.awayTeam))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((g) => ({
      id: g.id,
      start: g.startDate,
      ...(g.startTimeTBD && { timeUnknown: true }),
      name: gameName(g.notes),
      tv: [...new Set((channels.get(g.id) ?? []).map((m) => m.outlet))],
      teams: [side(g.awayTeam, g.awayId), side(g.homeTeam, g.homeId)],
    })),
};

const text = `${JSON.stringify(next, null, 1)}\n`;
const changed = !fs.existsSync(FILE) || fs.readFileSync(FILE, "utf8") !== text;
console.log(`${next.games.length} games left${next.over ? ", season over" : ""}; bowls.json: ${changed ? "changed" : "no changes"}`);
if (changed && !args.includes("--dry-run")) fs.writeFileSync(FILE, text);
