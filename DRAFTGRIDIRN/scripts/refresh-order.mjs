#!/usr/bin/env node
/**
 * Updates the draft order from the current NFL standings.
 *
 *   node scripts/refresh-order.mjs [--year 2027] [--dry-run]
 *
 * The slot order of all seven rounds is read from a public tracker. Who owns each pick comes
 * from classes/<year>/pick-trades.json, which is kept by hand: edit it when a pick is traded.
 * Compensatory picks are not included; the NFL awards them in March.
 * If the page cannot be read in full, nothing is written and the last good order stays.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { politeGet, toText } from "./refresh-class.mjs";

const args = process.argv.slice(2);
const YEAR = args.includes("--year") ? Number(args[args.indexOf("--year") + 1]) : 2027;
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), `../src/lib/classes/${YEAR}`);
const SOURCE = "https://sticktothemodel.com/nfl-draft-order";
const ROUNDS = 7;

const TEAMS = {
  Cardinals: "ARI", Falcons: "ATL", Ravens: "BAL", Bills: "BUF", Panthers: "CAR", Bears: "CHI", Bengals: "CIN", Browns: "CLE",
  Cowboys: "DAL", Broncos: "DEN", Lions: "DET", Packers: "GB", Texans: "HOU", Colts: "IND", Jaguars: "JAX", Chiefs: "KC",
  Raiders: "LV", Chargers: "LAC", Rams: "LAR", Dolphins: "MIA", Vikings: "MIN", Patriots: "NE", Saints: "NO", Giants: "NYG",
  Jets: "NYJ", Eagles: "PHI", Steelers: "PIT", "49ers": "SF", Seahawks: "SEA", Buccaneers: "TB", Titans: "TEN", Commanders: "WAS",
};
const TEAM_COUNT = Object.keys(TEAMS).length;

/** The team whose record set each pick, in order, for every round. */
export function readSlots(text) {
  if (!text.includes(`${YEAR} NFL Draft Order`)) throw new Error(`the page is not the ${YEAR} order`);
  const slots = [];
  // "| 8 | ▲ 3 | New York Jets | NYJ | from the Cowboys |": pick, move since last week, holder, short name, first owner.
  for (const [, pick, holder, original] of text.matchAll(/\| (\d+) \| (?:-|[▲▼] \d+) \| [^|]+ (\w+) \| \w+ \| (?:from the (\w+) \| )?/g)) {
    slots[pick - 1] ??= TEAMS[original ?? holder];
  }
  const rounds = Array.from({ length: ROUNDS }, (_, i) => slots.slice(i * TEAM_COUNT, (i + 1) * TEAM_COUNT));
  rounds.forEach((round, i) => {
    if (new Set(round.filter(Boolean)).size !== TEAM_COUNT) throw new Error(`round ${i + 1} is incomplete`);
  });
  return rounds;
}

/** Applies the trades to the slots. */
export function assignOwners(rounds, { traded, whicheverIsEarlier }) {
  return rounds.map((slots, i) => {
    const owners = { ...traded[i + 1] };
    for (const rule of whicheverIsEarlier.filter((r) => r.round === i + 1)) {
      const [first, second] = [...rule.picks].sort((a, b) => slots.indexOf(a) - slots.indexOf(b));
      owners[first] = rule.earlier;
      owners[second] = rule.later;
    }
    return slots.map((team) => {
      const abbr = owners[team] ?? team;
      return abbr === team ? { abbr } : { abbr, via: team };
    });
  });
}

async function main() {
  const file = path.join(DIR, "draft-order.json");
  const trades = JSON.parse(fs.readFileSync(path.join(DIR, "pick-trades.json"), "utf8"));
  const rounds = assignOwners(readSlots(toText(await politeGet(SOURCE))), trades);

  const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
  if (JSON.stringify(before?.rounds) === JSON.stringify(rounds)) return console.log("Draft order unchanged.");
  console.log(`Draft order: ${rounds.flat().length} picks, ${rounds.flat().filter((p) => p.via).length} traded.`);
  if (args.includes("--dry-run")) return;

  const updated = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const lines = rounds.map((r) => `    [\n${r.map((p) => `      ${JSON.stringify(p)}`).join(",\n")}\n    ]`);
  fs.writeFileSync(file, `{\n  "updated": "${updated}",\n  "rounds": [\n${lines.join(",\n")}\n  ]\n}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Draft order not updated: ${error.message}. Keeping the last good one.`);
    process.exitCode = 1;
  });
}
