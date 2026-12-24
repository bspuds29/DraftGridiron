/**
 * Counts how many of each past board's top players were really picked that high, for the
 * "How we did" page. Run it by hand once a draft is over: node scripts/score-boards.mjs
 *
 * Real picks come from nflverse. Anyone it cannot match is printed, because a nickname
 * ("Sauce" Gardner) would otherwise count as a miss. Add those to NICKNAMES.
 */
import { readFile, writeFile } from "node:fs/promises";
import { HISTORICAL_BOARDS } from "../src/lib/redraft-boards.ts";

const PICKS = process.env.PICKS_FILE ?? "https://github.com/nflverse/nflverse-data/releases/download/draft_picks/draft_picks.csv";
const OUT = new URL("../src/lib/past-boards.json", import.meta.url);
const TOPS = [10, 32, 50, 100];

/** Our name for a player, by year, and the one nflverse uses. */
const NICKNAMES = {
  2017: { "Jalen Tabor": "Teez Tabor" },
  2018: { "Darius Leonard": "Shaquille Leonard", "Obo Okoronkwo": "Ogbonnia Okoronkwo" },
  2019: { "Josh Allen": "Josh Hines-Allen", "Chauncey Gardner-Johnson": "C.J. Gardner-Johnson" },
  2020: { "Jeffrey Okudah": "Jeff Okudah", "Justin Madubuike": "Nnamdi Madubuike", "Josh Uche": "Joshua Uche" },
  2021: { "Trevon Moehrig-Woodard": "Tre'von Moehrig", "Jayson Oweh": "Odafe Oweh", "Joe Tryon": "Joe Tryon-Shoyinka", "Carlos Basham Jr.": "Boogie Basham" },
  2022: { "Ahmad Gardner": "Sauce Gardner", "Tariq Woolen": "Riq Woolen", "Cameron Jurgens": "Cam Jurgens" },
  2023: { "Nathaniel Dell": "Tank Dell", "Jartavius Martin": "Quan Martin", "Byron Young (TN)": "Byron Young" },
  2024: { "Olumuyiwa Fashanu": "Olu Fashanu", "Demeioun Robinson": "Chop Robinson" },
  2025: { "Cameron Ward": "Cam Ward", "Cameron Skattebo": "Cam Skattebo" },
  2026: { "Kevin Concepcion": "KC Concepcion" },
};

const simple = (name) => name.normalize("NFKD").toLowerCase().replace(/[^a-z\- ]/g, "").replace(/ (jr|sr|ii|iii|iv|v)$/, "").replace(/[^a-z]/g, "");
/** Enough to tell two schools apart: "Ohio St." and "Ohio State" agree. */
const school = (name) => name.toLowerCase().replace(/\bst\.?(?=\s|$)/g, "state").replace(/\(.*?\)|[^a-z ]/g, "").trim().split(" ")[0];

function parse(csv) {
  const rows = csv.trim().split("\n").map((line) => [...line.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "")));
  const [head, ...body] = rows;
  const at = (key) => head.indexOf(key);
  return body.map((r) => ({ season: +r[at("season")], pick: +r[at("pick")], name: r[at("pfr_player_name")], position: r[at("position")], college: r[at("college")] }));
}

const text = PICKS.startsWith("http") ? await fetch(PICKS).then((r) => { if (!r.ok) throw new Error(`nflverse: ${r.status}`); return r.text(); }) : await readFile(PICKS, "utf8");
const drafted = Map.groupBy(parse(text), (p) => p.season);

const result = [];
for (const [year, board] of Object.entries(HISTORICAL_BOARDS)) {
  const picks = drafted.get(+year);
  if (!picks) { console.log(`${year}: no picks yet`); continue; }
  const top = board.filter((p) => p.rank <= 100).map((p) => {
    const name = simple(NICKNAMES[year]?.[p.name] ?? p.name);
    const same = picks.filter((d) => simple(d.name) === name);
    // Two drafted players can share a name.
    const pickOut = (test) => { const left = same.filter(test); return left.length === 1 ? left : null; };
    const found = same.length < 2 ? same : pickOut((d) => d.position === p.position) ?? pickOut((d) => school(d.college) === school(p.college)) ?? [];
    if (!found.length) console.log(`${year}: #${p.rank} ${p.name}, ${p.college} was not drafted, or has another name`, same.map((d) => `${d.pick} ${d.college}`).join("; "));
    else if (school(found[0].college) !== school(p.college)) console.log(`${year}: check ${p.name}, ${p.college} against pick ${found[0].pick}, ${found[0].college}`);
    return { rank: p.rank, pick: found[0]?.pick ?? null };
  });
  result.push({ year: +year, ...Object.fromEntries(TOPS.map((n) => [`top${n}`, top.filter((p) => p.rank <= n && p.pick && p.pick <= n).length])) });
}

await writeFile(OUT, `[\n${result.map((r) => `  ${JSON.stringify(r)}`).join(",\n")}\n]\n`);
console.table(result);
